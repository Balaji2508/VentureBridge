package com.venturebridge.modules.auth;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.venturebridge.common.BadRequestException;
import com.venturebridge.common.TooManyRequestsException;
import com.venturebridge.modules.user.RoleName;
import com.venturebridge.modules.user.User;
import com.venturebridge.modules.user.UserRepository;
import com.venturebridge.security.UserDetailsServiceImpl;
import jakarta.mail.internet.MimeMessage;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.util.HtmlUtils;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.Deque;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ConcurrentLinkedDeque;

@Slf4j
@Service
@RequiredArgsConstructor
public class PasswordResetService {

    private static final SecureRandom SECURE_RANDOM = new SecureRandom();
    private static final int OTP_EXPIRY_MINUTES = 5;
    private static final int RESEND_COOLDOWN_SECONDS = 60;
    private static final int MAX_VERIFY_ATTEMPTS = 5;
    private static final int RATE_WINDOW_MINUTES = 15;
    private static final int MAX_REQUESTS_PER_WINDOW = 5;
    private static final int RESET_TOKEN_TTL_MINUTES = 10;

    private final UserRepository userRepository;
    private final PasswordResetOtpRepository otpRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final UserDetailsServiceImpl userDetailsService;
    private final ObjectProvider<JavaMailSender> mailSenderProvider;
    private final ObjectMapper objectMapper;

    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(10))
            .build();

    @Value("${spring.mail.username:}")
    private String mailUsername;

    @Value("${app.email.resend.api-key:}")
    private String resendApiKey;

    @Value("${app.email.resend.from-email:}")
    private String resendFromEmail;

    @Value("${app.email.resend.api-url:https://api.resend.com/emails}")
    private String resendApiUrl;

    // Uniform rate tracking per normalized email so rate limits behave consistently regardless of existence/role
    private final ConcurrentHashMap<String, Deque<LocalDateTime>> requestRateMap = new ConcurrentHashMap<>();

    @Transactional(noRollbackFor = {BadRequestException.class, TooManyRequestsException.class})
    public String requestFounderResetOtp(AuthDto.ForgotPasswordRequest request) {
        String email = request.getEmail().trim().toLowerCase();
        LocalDateTime now = LocalDateTime.now();

        enforceEmailRateLimit(email, now);

        User user = userRepository.findByEmail(email).orElse(null);
        if (user == null || !Boolean.TRUE.equals(user.getIsActive()) || !isFounderAccount(user)) {
            // Generic response avoids leaking account existence or role membership
            return "If an eligible Founder account exists for this email address, a 6-digit verification OTP has been sent.";
        }

        // Enforce DB-backed cooldown & hourly cap as defense-in-depth
        PasswordResetOtp latest = otpRepository.findFirstByUserIdOrderByIdDesc(user.getId()).orElse(null);
        if (latest != null && latest.getUsedAt() == null && now.isBefore(latest.getResendAvailableAt())) {
            long waitSec = Math.max(1, Duration.between(now, latest.getResendAvailableAt()).getSeconds());
            throw new TooManyRequestsException("Please wait " + waitSec + " seconds before requesting another OTP.");
        }

        long recentCount = otpRepository.countByUserIdAndCreatedAtAfter(user.getId(), now.minusMinutes(RATE_WINDOW_MINUTES));
        if (recentCount >= MAX_REQUESTS_PER_WINDOW) {
            throw new TooManyRequestsException("Too many password reset requests. Please try again in 15 minutes.");
        }

        // Invalidate any previous active/pending OTPs for this user
        otpRepository.invalidateAllActiveForUser(user.getId());

        String otp = String.format("%06d", SECURE_RANDOM.nextInt(1_000_000));
        PasswordResetOtp record = PasswordResetOtp.builder()
                .user(user)
                .email(email)
                .otpHash(passwordEncoder.encode(otp))
                .expiresAt(now.plusMinutes(OTP_EXPIRY_MINUTES))
                .resendAvailableAt(now.plusSeconds(RESEND_COOLDOWN_SECONDS))
                .attemptCount(0)
                .maxAttempts(MAX_VERIFY_ATTEMPTS)
                .invalidated(false)
                .createdAt(now)
                .build();
        otpRepository.save(record);

        dispatchOtpEmail(user, otp);
        return "If an eligible Founder account exists for this email address, a 6-digit verification OTP has been sent.";
    }

    @Transactional(noRollbackFor = {BadRequestException.class, TooManyRequestsException.class})
    public AuthDto.VerifyResetOtpResponse verifyFounderResetOtp(AuthDto.VerifyResetOtpRequest request) {
        String email = request.getEmail().trim().toLowerCase();
        String otp = request.getOtp().trim();
        LocalDateTime now = LocalDateTime.now();

        User user = userRepository.findByEmail(email).orElse(null);
        if (user == null || !Boolean.TRUE.equals(user.getIsActive()) || !isFounderAccount(user)) {
            throw new BadRequestException("Invalid or expired verification code.");
        }

        PasswordResetOtp record = otpRepository
                .findFirstByUserIdAndInvalidatedFalseAndUsedAtIsNullAndVerifiedAtIsNullOrderByIdDesc(user.getId())
                .orElseThrow(() -> new BadRequestException("Invalid, expired, or already used verification code. Please request a new OTP."));

        if (now.isAfter(record.getExpiresAt())) {
            record.setInvalidated(true);
            otpRepository.save(record);
            throw new BadRequestException("OTP has expired after 5 minutes. Please request a new verification code.");
        }

        if (record.getAttemptCount() >= record.getMaxAttempts()) {
            record.setInvalidated(true);
            otpRepository.save(record);
            throw new BadRequestException("Maximum verification attempts exceeded. Please request a new OTP.");
        }

        if (!passwordEncoder.matches(otp, record.getOtpHash())) {
            int updatedAttempts = record.getAttemptCount() + 1;
            record.setAttemptCount(updatedAttempts);
            if (updatedAttempts >= record.getMaxAttempts()) {
                record.setInvalidated(true);
                otpRepository.save(record);
                throw new BadRequestException("Invalid OTP. Maximum verification attempts reached — please request a new OTP.");
            }
            otpRepository.save(record);
            int remaining = record.getMaxAttempts() - updatedAttempts;
            throw new BadRequestException("Invalid OTP. " + remaining + " attempt" + (remaining == 1 ? "" : "s") + " remaining.");
        }

        // OTP matches: immediately invalidate the OTP itself and issue a short-lived single-use reset token
        byte[] rawTokenBytes = new byte[32];
        SECURE_RANDOM.nextBytes(rawTokenBytes);
        String rawResetToken = Base64.getUrlEncoder().withoutPadding().encodeToString(rawTokenBytes);

        record.setVerifiedAt(now);
        record.setInvalidated(true);
        record.setResetTokenHash(sha256Hex(rawResetToken));
        otpRepository.save(record);

        return AuthDto.VerifyResetOtpResponse.builder()
                .resetToken(rawResetToken)
                .message("OTP verified successfully. You can now set a new password.")
                .build();
    }

    @Transactional(noRollbackFor = BadRequestException.class)
    public void resetFounderPassword(AuthDto.ResetPasswordRequest request) {
        if (!request.getNewPassword().equals(request.getConfirmPassword())) {
            throw new BadRequestException("New password and confirmation password do not match.");
        }

        String email = request.getEmail().trim().toLowerCase();
        String resetToken = request.getResetToken().trim();
        LocalDateTime now = LocalDateTime.now();

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new BadRequestException("Invalid or expired password reset session."));

        if (!Boolean.TRUE.equals(user.getIsActive()) || !isFounderAccount(user)) {
            throw new BadRequestException("Password recovery via OTP is restricted to active Founder accounts.");
        }

        PasswordResetOtp verifiedRecord = otpRepository
                .findFirstByUserIdAndVerifiedAtIsNotNullAndUsedAtIsNullAndResetTokenHashIsNotNullOrderByIdDesc(user.getId())
                .orElseThrow(() -> new BadRequestException("No verified password reset session found. Please verify a fresh OTP."));

        if (verifiedRecord.getVerifiedAt().plusMinutes(RESET_TOKEN_TTL_MINUTES).isBefore(now)) {
            verifiedRecord.setUsedAt(now);
            verifiedRecord.setResetTokenHash(null);
            otpRepository.save(verifiedRecord);
            throw new BadRequestException("Password reset session expired. Please request a new OTP.");
        }

        String expectedHash = verifiedRecord.getResetTokenHash();
        String providedHash = sha256Hex(resetToken);
        if (!MessageDigest.isEqual(
                expectedHash.getBytes(StandardCharsets.UTF_8),
                providedHash.getBytes(StandardCharsets.UTF_8))) {
            throw new BadRequestException("Invalid or already used password reset token.");
        }

        user.setPassword(passwordEncoder.encode(request.getNewPassword()));
        userRepository.save(user);

        verifiedRecord.setUsedAt(now);
        verifiedRecord.setResetTokenHash(null);
        verifiedRecord.setInvalidated(true);
        otpRepository.save(verifiedRecord);
        otpRepository.invalidateAllActiveForUser(user.getId());

        // Invalidate active refresh tokens and cached security principal so old sessions/passwords stop working cleanly
        refreshTokenRepository.deleteByUserIdModifying(user.getId());
        userDetailsService.evictUser(user.getEmail());
        log.info("Founder password successfully reset via OTP for userId={}", user.getId());
    }

    private void enforceEmailRateLimit(String email, LocalDateTime now) {
        Deque<LocalDateTime> timestamps = requestRateMap.computeIfAbsent(email, k -> new ConcurrentLinkedDeque<>());
        synchronized (timestamps) {
            while (!timestamps.isEmpty() && timestamps.peekFirst().isBefore(now.minusMinutes(RATE_WINDOW_MINUTES))) {
                timestamps.pollFirst();
            }
            LocalDateTime last = timestamps.peekLast();
            if (last != null && last.plusSeconds(RESEND_COOLDOWN_SECONDS).isAfter(now)) {
                long waitSec = Math.max(1, Duration.between(now, last.plusSeconds(RESEND_COOLDOWN_SECONDS)).getSeconds());
                throw new TooManyRequestsException("Please wait " + waitSec + " seconds before requesting another OTP.");
            }
            if (timestamps.size() >= MAX_REQUESTS_PER_WINDOW) {
                throw new TooManyRequestsException("Too many password reset requests. Please try again in 15 minutes.");
            }
            timestamps.addLast(now);
        }
    }

    private boolean isFounderAccount(User user) {
        if ("ROLE_FOUNDER".equalsIgnoreCase(user.getPrimaryRole())) {
            return true;
        }
        return user.getRoles() != null && user.getRoles().stream()
                .anyMatch(r -> r.getName() == RoleName.ROLE_FOUNDER);
    }

    private void dispatchOtpEmail(User user, String otp) {
        String subject = "VentureBridge Founder Password Reset OTP";
        String html = buildOtpEmailHtml(user, otp);

        if (resendApiKey != null && !resendApiKey.isBlank()) {
            sendOtpViaResend(user, subject, html);
            return;
        }

        JavaMailSender mailSender = mailSenderProvider.getIfAvailable();
        if (mailSender != null && mailUsername != null && !mailUsername.isBlank()) {
            sendOtpViaSmtp(mailSender, user, subject, html);
            return;
        }

        log.warn("Neither RESEND_API_KEY nor SMTP mail sender is configured; cannot deliver OTP email for userId={}", user.getId());
        throw new BadRequestException("Email delivery service is currently unavailable. Please configure Resend API or SMTP credentials.");
    }

    private void sendOtpViaResend(User user, String subject, String html) {
        if (resendFromEmail == null || resendFromEmail.isBlank()) {
            log.warn("RESEND_FROM_EMAIL is not configured; cannot dispatch OTP email for userId={}", user.getId());
            throw new BadRequestException("Email sender address is not configured. Set RESEND_FROM_EMAIL.");
        }

        try {
            Map<String, Object> payload = new LinkedHashMap<>();
            payload.put("from", resendFromEmail.trim());
            payload.put("to", List.of(user.getEmail()));
            payload.put("subject", subject);
            payload.put("html", html);

            String endpoint = (resendApiUrl != null && !resendApiUrl.isBlank())
                    ? resendApiUrl.trim()
                    : "https://api.resend.com/emails";

            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(endpoint))
                    .timeout(Duration.ofSeconds(15))
                    .header("Authorization", "Bearer " + resendApiKey.trim())
                    .header("Content-Type", "application/json")
                    .header("User-Agent", "VentureBridge-Backend/1.0")
                    .POST(HttpRequest.BodyPublishers.ofString(objectMapper.writeValueAsString(payload)))
                    .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                log.error("Resend API rejected OTP email for userId={} with HTTP {}", user.getId(), response.statusCode());
                throw new BadRequestException("Unable to send verification email right now. Please try again shortly.");
            }
            log.info("Password reset OTP email dispatched via Resend HTTPS API for userId={}", user.getId());
        } catch (BadRequestException ex) {
            throw ex;
        } catch (Exception ex) {
            log.error("Failed to dispatch OTP email via Resend for userId={}: {}", user.getId(), ex.getMessage());
            throw new BadRequestException("Unable to send verification email right now. Please try again shortly.");
        }
    }

    private void sendOtpViaSmtp(JavaMailSender mailSender, User user, String subject, String html) {
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
            helper.setFrom(mailUsername);
            helper.setTo(user.getEmail());
            helper.setSubject(subject);
            helper.setText(html, true);
            mailSender.send(message);
            log.info("Password reset OTP email dispatched via SMTP for userId={}", user.getId());
        } catch (Exception ex) {
            log.error("Failed to dispatch OTP email via SMTP for userId={}: {}", user.getId(), ex.getMessage());
            throw new BadRequestException("Unable to send verification email right now. Please try again shortly.");
        }
    }

    private String buildOtpEmailHtml(User user, String otp) {
        String rawFirst = user.getFirstName() != null && !user.getFirstName().isBlank()
                ? user.getFirstName() : "Founder";
        String safeFirstName = HtmlUtils.htmlEscape(rawFirst);
        return """
            <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 540px; margin: 0 auto; background: #ffffff; border: 1px solid #e5e7eb; border-radius: 12px; padding: 28px; color: #101D36;">
              <h2 style="margin: 0 0 8px 0; color: #101D36;">Venture<span style="color: #C58A28;">Bridge</span></h2>
              <p style="margin: 0 0 18px 0; font-size: 13px; color: #64748b;">Founder Security &amp; Account Recovery</p>
              <p style="font-size: 15px;">Hello %s,</p>
              <p style="font-size: 14px; line-height: 1.6; color: #334155;">
                We received a request to reset the password for your VentureBridge Founder account. Use the 6-digit verification code below:
              </p>
              <div style="margin: 22px 0; padding: 16px; background: #f8f6f1; border: 1px solid #e6d5b2; border-radius: 10px; text-align: center;">
                <span style="font-size: 30px; font-weight: 700; letter-spacing: 8px; color: #101D36; font-family: monospace;">%s</span>
              </div>
              <p style="font-size: 13px; color: #475569; margin: 0 0 10px 0;">
                • This OTP is valid for <strong>5 minutes</strong> and can only be used once.<br/>
                • Never share this code with anyone, including VentureBridge staff.
              </p>
              <p style="font-size: 12px; color: #94a3b8; margin-top: 20px; border-top: 1px solid #f1f5f9; padding-top: 12px;">
                If you did not request a password reset, you can safely ignore this email — your password will remain unchanged.
              </p>
            </div>
            """.formatted(safeFirstName, otp);
    }

    private String sha256Hex(String input) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(input.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hash);
        } catch (Exception ex) {
            throw new IllegalStateException("SHA-256 unavailable", ex);
        }
    }
}
