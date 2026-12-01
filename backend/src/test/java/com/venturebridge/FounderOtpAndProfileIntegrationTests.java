package com.venturebridge;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.sun.net.httpserver.HttpServer;
import com.venturebridge.modules.auth.AuthDto;
import com.venturebridge.modules.auth.AuthService;
import com.venturebridge.modules.auth.PasswordResetOtp;
import com.venturebridge.modules.auth.PasswordResetOtpRepository;
import com.venturebridge.modules.auth.PasswordResetService;
import com.venturebridge.modules.auth.RefreshTokenRepository;
import com.venturebridge.modules.founder.FounderProfileRepository;
import com.venturebridge.modules.startup.PitchDeckStorageService;
import com.venturebridge.modules.user.Role;
import com.venturebridge.modules.user.RoleName;
import com.venturebridge.modules.user.RoleRepository;
import com.venturebridge.modules.user.User;
import com.venturebridge.modules.user.UserRepository;
import jakarta.mail.Session;
import jakarta.mail.internet.MimeMessage;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.util.Collections;
import java.util.HashSet;
import java.util.Properties;
import java.util.concurrent.atomic.AtomicReference;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import org.springframework.test.util.ReflectionTestUtils;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = {
        "spring.mail.username=noreply-test@venturebridge.in",
        "app.email.resend.api-key=",
        "app.email.resend.from-email="
})
@AutoConfigureMockMvc
class FounderOtpAndProfileIntegrationTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private RoleRepository roleRepository;

    @Autowired
    private PasswordResetOtpRepository otpRepository;

    @Autowired
    private RefreshTokenRepository refreshTokenRepository;

    @Autowired
    private FounderProfileRepository founderProfileRepository;

    @Autowired
    private AuthService authService;

    @Autowired
    private PasswordResetService passwordResetService;

    @Autowired
    private PitchDeckStorageService pitchDeckStorageService;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @MockitoBean
    private JavaMailSender mailSender;

    @BeforeEach
    void setupMailMock() {
        when(mailSender.createMimeMessage()).thenAnswer(inv -> new MimeMessage(Session.getInstance(new Properties())));
        doNothing().when(mailSender).send(any(MimeMessage.class));
    }

    @Test
    void founderForgotPasswordOtpLifecycleEnforcesAllSecurityRules() throws Exception {
        long ts = System.currentTimeMillis();
        String tempPwd = "EphemeralPass#" + ts;
        String newPwd = "UpdatedPass#" + ts;

        String f1Email = "otp.founder1." + ts + "@venturebridge.in";
        String f2Email = "otp.founder2." + ts + "@venturebridge.in";
        String nonFounderEmail = "otp.investor." + ts + "@venturebridge.in";

        AuthDto.AuthResponse reg1 = authService.register(AuthDto.RegisterRequest.builder()
                .email(f1Email).password(tempPwd).firstName("Aarav").lastName("Sharma")
                .phone("9876543210").role("FOUNDER").build());
        AuthDto.AuthResponse reg2 = authService.register(AuthDto.RegisterRequest.builder()
                .email(f2Email).password(tempPwd).firstName("Priya").lastName("Nair")
                .phone("9876543211").role("FOUNDER").build());
        AuthDto.AuthResponse regInv = authService.register(AuthDto.RegisterRequest.builder()
                .email(nonFounderEmail).password(tempPwd).firstName("Karan").lastName("Mehta")
                .phone("9876543212").role("INVESTOR").build());

        Long f1Id = reg1.getUser().getId();
        Long f2Id = reg2.getUser().getId();
        Long invId = regInv.getUser().getId();

        try {
            // 1. Investor / unknown email returns generic 200 without dispatching OTP email
            mockMvc.perform(post("/api/v1/auth/forgot-password")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"email\":\"" + nonFounderEmail + "\"}"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true));
            verify(mailSender, never()).send(any(MimeMessage.class));

            // 2. Founder OTP request sends email, hashes OTP in DB, never returns OTP
            MvcResult otpReqResult = mockMvc.perform(post("/api/v1/auth/forgot-password")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"email\":\"" + f1Email + "\"}"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andReturn();

            ArgumentCaptor<MimeMessage> mailCaptor = ArgumentCaptor.forClass(MimeMessage.class);
            verify(mailSender, times(1)).send(mailCaptor.capture());
            String otp1 = extractOtpFromMime(mailCaptor.getValue());
            assertTrue(otp1.matches("\\d{6}"));
            assertFalse(otpReqResult.getResponse().getContentAsString().contains(otp1));

            PasswordResetOtp stored1 = otpRepository.findFirstByUserIdOrderByIdDesc(f1Id).orElseThrow();
            assertNotEquals(otp1, stored1.getOtpHash());
            assertTrue(passwordEncoder.matches(otp1, stored1.getOtpHash()));

            // 3. 60-second resend cooldown rejects immediate repeat with HTTP 429
            mockMvc.perform(post("/api/v1/auth/forgot-password")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"email\":\"" + f1Email + "\"}"))
                    .andExpect(status().isTooManyRequests());

            // 4. Incorrect OTP rejected & attemptCount persisted
            String wrongOtp = otp1.equals("000000") ? "111111" : "000000";
            mockMvc.perform(post("/api/v1/auth/verify-reset-otp")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"email\":\"" + f1Email + "\",\"otp\":\"" + wrongOtp + "\"}"))
                    .andExpect(status().isBadRequest());
            assertEquals(1, otpRepository.findById(stored1.getId()).orElseThrow().getAttemptCount());

            // 5. Expired OTP is rejected
            stored1.setExpiresAt(LocalDateTime.now().minusMinutes(1));
            otpRepository.save(stored1);

            mockMvc.perform(post("/api/v1/auth/verify-reset-otp")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"email\":\"" + f1Email + "\",\"otp\":\"" + otp1 + "\"}"))
                    .andExpect(status().isBadRequest());

            // 6. Second founder tests valid OTP -> single-use resetToken -> OTP invalidation -> password reset -> login
            mockMvc.perform(post("/api/v1/auth/forgot-password")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"email\":\"" + f2Email + "\"}"))
                    .andExpect(status().isOk());

            verify(mailSender, times(2)).send(mailCaptor.capture());
            var sentMails = mailCaptor.getAllValues();
            String otp2 = extractOtpFromMime(sentMails.get(sentMails.size() - 1));

            MvcResult verifyRes = mockMvc.perform(post("/api/v1/auth/verify-reset-otp")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"email\":\"" + f2Email + "\",\"otp\":\"" + otp2 + "\"}"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.resetToken").isNotEmpty())
                    .andReturn();
            String resetToken = objectMapper.readTree(verifyRes.getResponse().getContentAsString())
                    .path("data").path("resetToken").asText();

            // Verified OTP cannot be reused
            mockMvc.perform(post("/api/v1/auth/verify-reset-otp")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"email\":\"" + f2Email + "\",\"otp\":\"" + otp2 + "\"}"))
                    .andExpect(status().isBadRequest());

            // Mismatched passwords rejected
            mockMvc.perform(post("/api/v1/auth/reset-password")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"email\":\"" + f2Email + "\",\"resetToken\":\"" + resetToken + "\",\"newPassword\":\"" + newPwd + "\",\"confirmPassword\":\"Mismatch@123\"}"))
                    .andExpect(status().isBadRequest());

            // Valid password reset succeeds
            mockMvc.perform(post("/api/v1/auth/reset-password")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"email\":\"" + f2Email + "\",\"resetToken\":\"" + resetToken + "\",\"newPassword\":\"" + newPwd + "\",\"confirmPassword\":\"" + newPwd + "\"}"))
                    .andExpect(status().isOk());

            // Reset token cannot be reused
            mockMvc.perform(post("/api/v1/auth/reset-password")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"email\":\"" + f2Email + "\",\"resetToken\":\"" + resetToken + "\",\"newPassword\":\"" + newPwd + "2\",\"confirmPassword\":\"" + newPwd + "2\"}"))
                    .andExpect(status().isBadRequest());

            // Old password fails; new password logs in
            mockMvc.perform(post("/api/v1/auth/login")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"email\":\"" + f2Email + "\",\"password\":\"" + tempPwd + "\"}"))
                    .andExpect(status().isUnauthorized());

            mockMvc.perform(post("/api/v1/auth/login")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"email\":\"" + f2Email + "\",\"password\":\"" + newPwd + "\"}"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.accessToken").isNotEmpty());
        } finally {
            deleteUserCascade(f1Id);
            deleteUserCascade(f2Id);
            deleteUserCascade(invId);
        }
    }

    @Test
    void profileNameUpdateWorksAcrossAllFourRolesAndRejectsInvalidInput() throws Exception {
        long ts = System.currentTimeMillis();
        String tempPwd = "RoleProfile#" + ts;
        String[] roles = {"FOUNDER", "INVESTOR", "CUSTOMER", "ADMIN"};

        for (String role : roles) {
            String email = "name.test." + role.toLowerCase() + "." + ts + "@venturebridge.in";
            RoleName roleEnum = RoleName.valueOf("ROLE_" + role);
            Role roleEntity = roleRepository.findByName(roleEnum)
                    .orElseGet(() -> roleRepository.save(Role.builder().name(roleEnum).build()));

            User created = userRepository.save(User.builder()
                    .email(email)
                    .password(passwordEncoder.encode(tempPwd))
                    .firstName("Orig")
                    .lastName(role)
                    .phone("9876543210")
                    .primaryRole("ROLE_" + role)
                    .isVerified(true)
                    .isActive(true)
                    .roles(new HashSet<>(Collections.singletonList(roleEntity)))
                    .build());

            try {
                String token = loginForToken(email, tempPwd);

                // Invalid name characters rejected
                mockMvc.perform(put("/api/v1/auth/profile")
                                .header("Authorization", "Bearer " + token)
                                .contentType(MediaType.APPLICATION_JSON)
                                .content("{\"firstName\":\"Bad<123>\",\"lastName\":\"User\"}"))
                        .andExpect(status().isBadRequest());

                // Blank name rejected
                mockMvc.perform(put("/api/v1/auth/profile")
                                .header("Authorization", "Bearer " + token)
                                .contentType(MediaType.APPLICATION_JSON)
                                .content("{\"firstName\":\"   \",\"lastName\":\"User\"}"))
                        .andExpect(status().isBadRequest());

                // Valid Indian/international name trimmed & persisted; injected id/role ignored
                mockMvc.perform(put("/api/v1/auth/profile")
                                .header("Authorization", "Bearer " + token)
                                .contentType(MediaType.APPLICATION_JSON)
                                .content("{\"id\":1,\"primaryRole\":\"ROLE_ADMIN\",\"isVerified\":true,\"firstName\":\"  R. Ananya  \",\"lastName\":\"  O'Connor  \"}"))
                        .andExpect(status().isOk())
                        .andExpect(jsonPath("$.data.firstName").value("R. Ananya"))
                        .andExpect(jsonPath("$.data.lastName").value("O'Connor"))
                        .andExpect(jsonPath("$.data.fullName").value("R. Ananya O'Connor"))
                        .andExpect(jsonPath("$.data.primaryRole").value("ROLE_" + role));

                User persisted = userRepository.findById(created.getId()).orElseThrow();
                assertEquals("R. Ananya", persisted.getFirstName());
                assertEquals("O'Connor", persisted.getLastName());
                assertEquals("ROLE_" + role, persisted.getPrimaryRole());
            } finally {
                deleteUserCascade(created.getId());
            }
        }
    }

    @Test
    void founderForgotPasswordDispatchesViaResendHttpsApiAndProductionStorageGuardBlocksEphemeralDisk() throws Exception {
        long ts = System.currentTimeMillis();
        String tempPwd = "EphemeralPass#" + ts;
        String email = "otp.resend." + ts + "@venturebridge.in";
        AuthDto.AuthResponse reg = authService.register(AuthDto.RegisterRequest.builder()
                .email(email).password(tempPwd).firstName("Rohan").lastName("Kapoor")
                .phone("9876543299").role("FOUNDER").build());
        Long userId = reg.getUser().getId();

        AtomicReference<String> capturedAuthHeader = new AtomicReference<>("");
        AtomicReference<String> capturedBody = new AtomicReference<>("");
        HttpServer server = HttpServer.create(new InetSocketAddress(0), 0);
        server.createContext("/emails", exchange -> {
            capturedAuthHeader.set(exchange.getRequestHeaders().getFirst("Authorization"));
            capturedBody.set(new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8));
            byte[] resp = "{\"id\":\"re_mock_123\"}".getBytes(StandardCharsets.UTF_8);
            exchange.sendResponseHeaders(200, resp.length);
            exchange.getResponseBody().write(resp);
            exchange.close();
        });
        server.start();
        String localEndpoint = "http://localhost:" + server.getAddress().getPort() + "/emails";

        try {
            ReflectionTestUtils.setField(passwordResetService, "resendApiKey", "re_test_mock_key");
            ReflectionTestUtils.setField(passwordResetService, "resendFromEmail", "VentureBridge <noreply@venturebridge.in>");
            ReflectionTestUtils.setField(passwordResetService, "resendApiUrl", localEndpoint);

            mockMvc.perform(post("/api/v1/auth/forgot-password")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"email\":\"" + email + "\"}"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true));

            verify(mailSender, never()).send(any(MimeMessage.class));
            assertEquals("Bearer re_test_mock_key", capturedAuthHeader.get());

            JsonNode json = objectMapper.readTree(capturedBody.get());
            assertEquals("VentureBridge <noreply@venturebridge.in>", json.path("from").asText());
            assertEquals(email, json.path("to").get(0).asText());
            assertEquals("VentureBridge Founder Password Reset OTP", json.path("subject").asText());
            assertTrue(Pattern.compile(">\\s*\\d{6}\\s*<").matcher(json.path("html").asText()).find());

            // Production persistent storage guard prevents ephemeral local fallback when required without Supabase keys
            if (!pitchDeckStorageService.isSupabaseConfigured()) {
                ReflectionTestUtils.setField(pitchDeckStorageService, "requirePersistentStorage", true);
                assertThrows(com.venturebridge.common.BadRequestException.class,
                        () -> pitchDeckStorageService.storePdf(1L, "%PDF-1.4\n%%EOF".getBytes(StandardCharsets.US_ASCII)));
            }
        } finally {
            ReflectionTestUtils.setField(passwordResetService, "resendApiKey", "");
            ReflectionTestUtils.setField(passwordResetService, "resendFromEmail", "");
            ReflectionTestUtils.setField(passwordResetService, "resendApiUrl", "https://api.resend.com/emails");
            ReflectionTestUtils.setField(pitchDeckStorageService, "requirePersistentStorage", false);
            server.stop(0);
            deleteUserCascade(userId);
        }
    }

    private void deleteUserCascade(Long userId) {
        if (userId == null) return;
        jdbcTemplate.update("DELETE FROM password_reset_otps WHERE user_id = ?", userId);
        jdbcTemplate.update("DELETE FROM refresh_tokens WHERE user_id = ?", userId);
        jdbcTemplate.update("DELETE FROM founder_profiles WHERE user_id = ?", userId);
        jdbcTemplate.update("DELETE FROM investor_profiles WHERE user_id = ?", userId);
        jdbcTemplate.update("DELETE FROM customer_profiles WHERE user_id = ?", userId);
        jdbcTemplate.update("DELETE FROM user_roles WHERE user_id = ?", userId);
        jdbcTemplate.update("DELETE FROM users WHERE id = ?", userId);
    }

    private String loginForToken(String email, String password) throws Exception {
        MvcResult res = mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\",\"password\":\"" + password + "\"}"))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode root = objectMapper.readTree(res.getResponse().getContentAsString());
        return root.path("data").path("accessToken").asText();
    }

    private String extractOtpFromMime(MimeMessage msg) throws Exception {
        String bodyText = extractMimeContent(msg.getContent());
        Matcher m = Pattern.compile(">\\s*(\\d{6})\\s*<").matcher(bodyText);
        if (m.find()) return m.group(1);
        Matcher fallback = Pattern.compile("\\b(\\d{6})\\b").matcher(bodyText);
        assertTrue(fallback.find(), "Expected 6-digit OTP in email body");
        return fallback.group(1);
    }

    private String extractMimeContent(Object content) throws Exception {
        if (content instanceof String s) {
            return s;
        }
        if (content instanceof jakarta.mail.Multipart mp) {
            StringBuilder sb = new StringBuilder();
            for (int i = 0; i < mp.getCount(); i++) {
                sb.append(extractMimeContent(mp.getBodyPart(i).getContent()));
            }
            return sb.toString();
        }
        return "";
    }
}
