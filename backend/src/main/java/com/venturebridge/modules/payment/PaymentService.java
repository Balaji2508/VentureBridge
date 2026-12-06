package com.venturebridge.modules.payment;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.venturebridge.common.BadRequestException;
import com.venturebridge.common.ResourceNotFoundException;
import com.venturebridge.modules.startup.Startup;
import com.venturebridge.modules.startup.StartupRepository;
import com.venturebridge.modules.subscription.Subscription;
import com.venturebridge.modules.subscription.SubscriptionPlan;
import com.venturebridge.modules.subscription.SubscriptionPlanRepository;
import com.venturebridge.modules.subscription.SubscriptionService;
import com.venturebridge.modules.user.User;
import com.venturebridge.modules.user.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.Map;

@Slf4j
@Service
@RequiredArgsConstructor
public class PaymentService {

    private final PaymentTransactionRepository paymentRepository;
    private final SubscriptionPlanRepository planRepository;
    private final SubscriptionService subscriptionService;
    private final UserRepository userRepository;
    private final StartupRepository startupRepository;
    private final ObjectMapper objectMapper;

    @Value("${app.razorpay.key-id:}")
    private String razorpayKeyId;

    @Value("${app.razorpay.key-secret:}")
    private String razorpayKeySecret;

    @Value("${app.razorpay.webhook-secret:}")
    private String razorpayWebhookSecret;

    @Value("${app.tax.gst-rate:0.18}")
    private BigDecimal gstRate;

    private static final String PLATFORM_GSTIN = "29AABCV2026B1Z5"; // VentureBridge India Platform GSTIN
    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(10))
            .build();

    @Transactional
    public PaymentDto.OrderResponse createOrder(Long userId, PaymentDto.OrderRequest request) {
        if (razorpayKeyId == null || razorpayKeyId.isBlank() || razorpayKeySecret == null || razorpayKeySecret.isBlank()) {
            throw new BadRequestException("Razorpay gateway credentials are not configured on the server.");
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", userId));

        SubscriptionPlan plan = resolvePlan(request.getPlanCode(), request.getPlanId());

        Startup startup = null;
        if (request.getStartupId() != null) {
            startup = startupRepository.findById(request.getStartupId())
                    .orElseThrow(() -> new ResourceNotFoundException("Startup", "id", request.getStartupId()));
            if (!startup.getFounder().getId().equals(userId)) {
                throw new BadRequestException("You do not own the selected startup.");
            }
        }

        boolean isAnnual = "ANNUAL".equalsIgnoreCase(request.getBillingCycle());
        BigDecimal baseAmount = isAnnual ? plan.getPriceAnnual() : plan.getPriceMonthly();
        if (baseAmount == null || baseAmount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new BadRequestException("This plan is free and does not require a Razorpay order.");
        }
        BigDecimal taxAmount = baseAmount.multiply(gstRate).setScale(2, RoundingMode.HALF_UP);
        BigDecimal totalAmount = baseAmount.add(taxAmount).setScale(2, RoundingMode.HALF_UP);
        long amountInPaise = totalAmount.multiply(new BigDecimal("100")).longValue();

        String txRef = "VB-TXN-" + System.currentTimeMillis();
        String razorpayOrderId = createRemoteRazorpayOrder(amountInPaise, txRef, user.getId(), startup, plan, isAnnual);

        PaymentTransaction transaction = PaymentTransaction.builder()
                .user(user)
                .startup(startup)
                .transactionReference(txRef)
                .paymentGateway("RAZORPAY")
                .razorpayOrderId(razorpayOrderId)
                .baseAmount(baseAmount)
                .taxAmount(taxAmount)
                .amount(totalAmount)
                .currency("INR")
                .status("PENDING")
                .planCode(plan.getCode())
                .billingCycle(isAnnual ? "ANNUAL" : "MONTHLY")
                .gstin(request.getGstin() != null ? request.getGstin() : user.getGstin())
                .createdAt(LocalDateTime.now())
                .build();

        paymentRepository.save(transaction);

        return PaymentDto.OrderResponse.builder()
                .orderId(razorpayOrderId)
                .amount(amountInPaise)
                .amountInPaise(amountInPaise)
                .subscriptionPlanId(plan.getId())
                .startupId(startup != null ? startup.getId() : null)
                .startupName(startup != null ? startup.getName() : null)
                .baseAmount(baseAmount)
                .taxAmount(taxAmount)
                .totalAmount(totalAmount)
                .currency("INR")
                .keyId(razorpayKeyId)
                .planName(plan.getName())
                .billingCycle(isAnnual ? "ANNUAL" : "MONTHLY")
                .transactionReference(txRef)
                .gstin(transaction.getGstin())
                .build();
    }

    private String createRemoteRazorpayOrder(
            long amountInPaise,
            String receipt,
            Long userId,
            Startup startup,
            SubscriptionPlan plan,
            boolean isAnnual) {
        try {
            Map<String, Object> notes = new LinkedHashMap<>();
            notes.put("userId", String.valueOf(userId));
            notes.put("planCode", plan.getCode());
            notes.put("billingCycle", isAnnual ? "ANNUAL" : "MONTHLY");
            if (startup != null) {
                notes.put("startupId", String.valueOf(startup.getId()));
            }

            Map<String, Object> payload = new LinkedHashMap<>();
            payload.put("amount", amountInPaise);
            payload.put("currency", "INR");
            payload.put("receipt", receipt);
            payload.put("payment_capture", 1);
            payload.put("notes", notes);

            String basicAuth = Base64.getEncoder().encodeToString(
                    (razorpayKeyId.trim() + ":" + razorpayKeySecret.trim()).getBytes(StandardCharsets.UTF_8));

            HttpRequest httpRequest = HttpRequest.newBuilder()
                    .uri(URI.create("https://api.razorpay.com/v1/orders"))
                    .timeout(Duration.ofSeconds(15))
                    .header("Authorization", "Basic " + basicAuth)
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(objectMapper.writeValueAsString(payload)))
                    .build();

            HttpResponse<String> response = httpClient.send(httpRequest, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() >= 200 && response.statusCode() < 300) {
                JsonNode root = objectMapper.readTree(response.body());
                String orderId = root.path("id").asText("");
                if (!orderId.isBlank()) {
                    return orderId;
                }
            }
            log.error("Razorpay order creation rejected (HTTP {})", response.statusCode());
            throw new BadRequestException("Unable to create Razorpay order. Verify your Razorpay API credentials and try again.");
        } catch (BadRequestException ex) {
            throw ex;
        } catch (Exception ex) {
            log.error("Razorpay order creation failed: {}", ex.getMessage());
            throw new BadRequestException("Could not reach Razorpay Orders API. Please try again.");
        }
    }

    @Transactional(noRollbackFor = BadRequestException.class)
    public PaymentTransaction verifyAndActivate(Long userId, PaymentDto.VerifyRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", userId));

        String effOrderId = request.getEffectiveOrderId();
        String effPaymentId = request.getEffectivePaymentId();
        String effSignature = request.getEffectiveSignature();

        if (effOrderId == null || effOrderId.isBlank() || effPaymentId == null || effPaymentId.isBlank() || effSignature == null || effSignature.isBlank()) {
            throw new BadRequestException("Payment verification details (Order ID, Payment ID, Signature) are required.");
        }

        PaymentTransaction existingTx = paymentRepository.findByRazorpayOrderId(effOrderId).orElse(null);
        if (existingTx != null) {
            if (!existingTx.getUser().getId().equals(userId)) {
                throw new BadRequestException("Unauthorized payment order verification.");
            }
            if ("SUCCESS".equalsIgnoreCase(existingTx.getStatus())) {
                return existingTx;
            }
        }

        SubscriptionPlan plan = resolvePlan(
                request.getPlanCode() != null && !request.getPlanCode().isBlank()
                        ? request.getPlanCode()
                        : (existingTx != null ? existingTx.getPlanCode() : null),
                request.getEffectivePlanId());

        Long targetStartupId = request.getStartupId() != null
                ? request.getStartupId()
                : (existingTx != null ? existingTx.getStartupId() : null);

        Startup startup = null;
        if (targetStartupId != null) {
            startup = startupRepository.findById(targetStartupId)
                    .orElseThrow(() -> new ResourceNotFoundException("Startup", "id", targetStartupId));
            if (!startup.getFounder().getId().equals(userId)) {
                throw new BadRequestException("You do not own the startup associated with this payment.");
            }
        }

        String effectiveCycle = request.getBillingCycle() != null && !request.getBillingCycle().isBlank()
                ? request.getBillingCycle()
                : (existingTx != null && existingTx.getBillingCycle() != null ? existingTx.getBillingCycle() : "MONTHLY");
        boolean isAnnual = "ANNUAL".equalsIgnoreCase(effectiveCycle);

        // Strict server-side Razorpay HMAC SHA-256 verification (no simulation or bypass signatures)
        if (!verifyOrderPaymentSignature(effOrderId, effPaymentId, effSignature)) {
            if (existingTx != null && !"SUCCESS".equalsIgnoreCase(existingTx.getStatus())) {
                existingTx.setStatus("FAILED");
                paymentRepository.save(existingTx);
            }
            throw new BadRequestException("Server-side Razorpay signature verification failed. Subscription was not activated.");
        }

        return finalizeSuccessfulPayment(user, startup, existingTx, plan, isAnnual, effOrderId, effPaymentId, effSignature, request.getGstin());
    }

    @Transactional
    public String handleWebhook(String rawPayload, String webhookSignature) {
        String secret = (razorpayWebhookSecret != null && !razorpayWebhookSecret.isBlank())
                ? razorpayWebhookSecret
                : razorpayKeySecret;
        if (secret == null || secret.isBlank() || webhookSignature == null || webhookSignature.isBlank()) {
            throw new BadRequestException("Missing webhook secret or X-Razorpay-Signature header.");
        }
        if (!verifyHmacSha256(rawPayload, webhookSignature, secret)) {
            throw new BadRequestException("Invalid Razorpay webhook signature.");
        }

        try {
            JsonNode root = objectMapper.readTree(rawPayload);
            String event = root.path("event").asText("");
            JsonNode paymentEntity = root.path("payload").path("payment").path("entity");
            JsonNode orderEntity = root.path("payload").path("order").path("entity");

            String orderId = !paymentEntity.path("order_id").asText("").isBlank()
                    ? paymentEntity.path("order_id").asText("")
                    : orderEntity.path("id").asText("");
            String paymentId = paymentEntity.path("id").asText("");

            if (orderId.isBlank()) {
                return "Webhook ignored: missing order_id";
            }

            PaymentTransaction tx = paymentRepository.findByRazorpayOrderId(orderId).orElse(null);
            if (tx == null) {
                log.warn("Webhook received for unknown orderId={}", orderId);
                return "Order not tracked";
            }

            if ("SUCCESS".equalsIgnoreCase(tx.getStatus())) {
                return "Already processed";
            }

            if ("payment.captured".equalsIgnoreCase(event) || "order.paid".equalsIgnoreCase(event)) {
                SubscriptionPlan plan = resolvePlan(tx.getPlanCode(), null);
                boolean isAnnual = "ANNUAL".equalsIgnoreCase(tx.getBillingCycle());
                finalizeSuccessfulPayment(
                        tx.getUser(),
                        tx.getStartup(),
                        tx,
                        plan,
                        isAnnual,
                        orderId,
                        paymentId.isBlank() ? tx.getRazorpayPaymentId() : paymentId,
                        webhookSignature,
                        tx.getGstin());
                return "Payment verified and subscription activated via webhook";
            }

            if ("payment.failed".equalsIgnoreCase(event)) {
                tx.setStatus("FAILED");
                if (!paymentId.isBlank()) {
                    tx.setRazorpayPaymentId(paymentId);
                }
                paymentRepository.save(tx);
                return "Payment failure recorded via webhook";
            }

            return "Webhook event ignored: " + event;
        } catch (BadRequestException ex) {
            throw ex;
        } catch (Exception ex) {
            log.error("Failed parsing Razorpay webhook payload: {}", ex.getMessage());
            throw new BadRequestException("Malformed Razorpay webhook payload.");
        }
    }

    @Transactional
    public PaymentTransaction markPaymentFailed(Long userId, String orderId) {
        if (orderId == null || orderId.isBlank()) {
            throw new BadRequestException("Order ID is required.");
        }
        PaymentTransaction tx = paymentRepository.findByRazorpayOrderId(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("PaymentTransaction", "orderId", orderId));
        if (!tx.getUser().getId().equals(userId)) {
            throw new BadRequestException("Unauthorized payment order access.");
        }
        if ("SUCCESS".equalsIgnoreCase(tx.getStatus())) {
            return tx;
        }
        tx.setStatus("FAILED");
        return paymentRepository.save(tx);
    }

    @Transactional(readOnly = true)
    public PaymentDto.ReceiptResponse getReceipt(Long userId, Long transactionId) {
        PaymentTransaction tx = paymentRepository.findById(transactionId)
                .orElseThrow(() -> new ResourceNotFoundException("PaymentTransaction", "id", transactionId));

        User user = tx.getUser();
        if (!user.getId().equals(userId)) {
            throw new BadRequestException("You are not authorized to view this payment receipt.");
        }
        if ((!"PAID".equalsIgnoreCase(tx.getStatus()) && !"SUCCESS".equalsIgnoreCase(tx.getStatus()))
                || tx.getInvoiceNumber() == null || tx.getInvoiceNumber().isBlank()) {
            throw new BadRequestException("Tax invoice is only generated for verified paid transactions.");
        }

        return PaymentDto.ReceiptResponse.builder()
                .invoiceNumber(tx.getInvoiceNumber())
                .transactionReference(tx.getTransactionReference())
                .razorpayOrderId(tx.getRazorpayOrderId())
                .razorpayPaymentId(tx.getRazorpayPaymentId())
                .paymentDate(tx.getCreatedAt())
                .userName(user.getFullName())
                .userEmail(user.getEmail())
                .userPhone(user.getPhone())
                .businessAddress(user.getBusinessAddress())
                .city(user.getCity())
                .state(user.getState())
                .pincode(user.getPincode())
                .userGstin(tx.getGstin() != null ? tx.getGstin() : user.getGstin())
                .platformGstin(PLATFORM_GSTIN)
                .planName(tx.getPlanName())
                .startupId(tx.getStartupId())
                .startupName(tx.getStartupName())
                .billingCycle(tx.getBillingCycle() != null ? tx.getBillingCycle() : "MONTHLY")
                .baseAmount(tx.getBaseAmount())
                .taxAmount(tx.getTaxAmount())
                .totalAmount(tx.getAmount())
                .currency("INR")
                .status(tx.getStatus())
                .build();
    }

    private PaymentTransaction finalizeSuccessfulPayment(
            User user,
            Startup startup,
            PaymentTransaction transaction,
            SubscriptionPlan plan,
            boolean isAnnual,
            String orderId,
            String paymentId,
            String signature,
            String gstin) {
        if (transaction != null && "SUCCESS".equalsIgnoreCase(transaction.getStatus())) {
            return transaction;
        }

        BigDecimal baseAmount = isAnnual ? plan.getPriceAnnual() : plan.getPriceMonthly();
        BigDecimal taxAmount = baseAmount.multiply(gstRate).setScale(2, RoundingMode.HALF_UP);
        BigDecimal totalAmount = baseAmount.add(taxAmount).setScale(2, RoundingMode.HALF_UP);

        Long startupId = startup != null ? startup.getId() : null;
        Subscription updatedSub = subscriptionService.upgradeSubscription(
                user.getId(), plan.getCode(), isAnnual ? "ANNUAL" : "MONTHLY", startupId);

        if (transaction == null) {
            transaction = PaymentTransaction.builder()
                    .user(user)
                    .startup(startup)
                    .subscription(updatedSub)
                    .transactionReference("VB-TXN-" + System.currentTimeMillis())
                    .paymentGateway("RAZORPAY")
                    .razorpayOrderId(orderId)
                    .razorpayPaymentId(paymentId)
                    .razorpaySignature(signature)
                    .baseAmount(baseAmount)
                    .taxAmount(taxAmount)
                    .amount(totalAmount)
                    .currency("INR")
                    .status("SUCCESS")
                    .gstin(gstin != null ? gstin : user.getGstin())
                    .createdAt(LocalDateTime.now())
                    .build();
        } else {
            if (startup != null) transaction.setStartup(startup);
            transaction.setSubscription(updatedSub);
            if (paymentId != null) transaction.setRazorpayPaymentId(paymentId);
            if (signature != null) transaction.setRazorpaySignature(signature);
            transaction.setStatus("SUCCESS");
            if (gstin != null) transaction.setGstin(gstin);
        }

        transaction.setPlanCode(plan.getCode());
        transaction.setBillingCycle(isAnnual ? "ANNUAL" : "MONTHLY");
        transaction = paymentRepository.save(transaction);

        if (transaction.getInvoiceNumber() == null || transaction.getInvoiceNumber().isBlank()) {
            String invoiceNumber = "VB-INV-2026-" + String.format("%05d", transaction.getId());
            transaction.setInvoiceNumber(invoiceNumber);
            transaction.setInvoiceUrl("/api/v1/payments/receipt/" + transaction.getId());
            transaction = paymentRepository.save(transaction);
        }
        return transaction;
    }

    private SubscriptionPlan resolvePlan(String planCode, Long planId) {
        SubscriptionPlan plan = null;
        if (planCode != null && !planCode.isBlank()) {
            plan = planRepository.findByCode(planCode).orElse(null);
        }
        if (plan == null && planId != null) {
            plan = planRepository.findById(planId).orElse(null);
        }
        if (plan == null) {
            plan = planRepository.findByCode("GROWTH")
                    .orElseThrow(() -> new ResourceNotFoundException("SubscriptionPlan", "code", "GROWTH"));
        }
        return plan;
    }

    private boolean verifyOrderPaymentSignature(String orderId, String paymentId, String signature) {
        if (razorpayKeySecret == null || razorpayKeySecret.isBlank() || orderId == null || paymentId == null || signature == null) {
            return false;
        }
        return verifyHmacSha256(orderId + "|" + paymentId, signature, razorpayKeySecret);
    }

    private boolean verifyHmacSha256(String payload, String providedHexSignature, String secret) {
        if (payload == null || providedHexSignature == null || secret == null || secret.isBlank()) {
            return false;
        }
        try {
            Mac sha256Hmac = Mac.getInstance("HmacSHA256");
            SecretKeySpec secretKey = new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256");
            sha256Hmac.init(secretKey);
            byte[] hash = sha256Hmac.doFinal(payload.getBytes(StandardCharsets.UTF_8));
            StringBuilder hexString = new StringBuilder();
            for (byte b : hash) {
                String hex = Integer.toHexString(0xff & b);
                if (hex.length() == 1) hexString.append('0');
                hexString.append(hex);
            }
            return MessageDigest.isEqual(
                    hexString.toString().toLowerCase().getBytes(StandardCharsets.UTF_8),
                    providedHexSignature.trim().toLowerCase().getBytes(StandardCharsets.UTF_8));
        } catch (Exception ex) {
            log.error("Error computing HMAC signature verification", ex);
            return false;
        }
    }
}
