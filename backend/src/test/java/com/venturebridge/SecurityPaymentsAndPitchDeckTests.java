package com.venturebridge;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.venturebridge.modules.auth.AuthDto;
import com.venturebridge.modules.auth.AuthService;
import com.venturebridge.modules.payment.PaymentTransaction;
import com.venturebridge.modules.payment.PaymentTransactionRepository;
import com.venturebridge.modules.startup.PitchDeckStorageService;
import com.venturebridge.modules.startup.Startup;
import com.venturebridge.modules.startup.StartupDocument;
import com.venturebridge.modules.startup.StartupDocumentRepository;
import com.venturebridge.modules.startup.StartupRepository;
import com.venturebridge.modules.subscription.SubscriptionPlanRepository;
import com.venturebridge.modules.user.User;
import com.venturebridge.modules.user.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
class SecurityPaymentsAndPitchDeckTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private AuthService authService;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private StartupRepository startupRepository;

    @Autowired
    private StartupDocumentRepository documentRepository;

    @Autowired
    private PaymentTransactionRepository paymentRepository;

    @Autowired
    private SubscriptionPlanRepository planRepository;

    @Autowired
    private PitchDeckStorageService pitchDeckStorageService;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Value("${app.razorpay.key-secret:}")
    private String razorpayKeySecret;

    @Value("${app.razorpay.webhook-secret:}")
    private String razorpayWebhookSecret;

    @Test
    void paymentVerificationRejectsSimulationAndHandlesWebhookIdempotently() throws Exception {
        long ts = System.currentTimeMillis();
        String pwd = "PayTest#" + ts;
        String email = "pay.founder." + ts + "@venturebridge.in";
        AuthDto.AuthResponse reg = authService.register(AuthDto.RegisterRequest.builder()
                .email(email).password(pwd).firstName("Rohan").lastName("Kapoor")
                .phone("9876543219").role("FOUNDER").build());
        Long founderId = reg.getUser().getId();
        User founder = userRepository.findById(founderId).orElseThrow();
        String token = reg.getAccessToken();

        Startup startup = startupRepository.save(Startup.builder()
                .founder(founder)
                .name("SecurePay Startup " + ts)
                .slug("securepay-" + ts)
                .shortDescription("Payment security verification test")
                .industry("FinTech")
                .fundingStage("Seed")
                .status("ACTIVE")
                .isPublished(true)
                .build());

        try {
            assertNotNull(razorpayKeySecret);
            assertFalse(razorpayKeySecret.isBlank());

            String orderId1 = "order_test_sec_" + ts;
            paymentRepository.save(PaymentTransaction.builder()
                    .user(founder).startup(startup)
                    .transactionReference("VB-TXN-TEST-1-" + ts)
                    .razorpayOrderId(orderId1)
                    .baseAmount(new BigDecimal("999.00"))
                    .taxAmount(new BigDecimal("179.82"))
                    .amount(new BigDecimal("1178.82"))
                    .status("PENDING")
                    .planCode("GROWTH")
                    .billingCycle("MONTHLY")
                    .createdAt(LocalDateTime.now())
                    .build());

            // 1. Old sandbox backdoor signature & unverified signatures must be rejected (400)
            mockMvc.perform(post("/api/v1/payments/verify")
                            .header("Authorization", "Bearer " + token)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"razorpayOrderId\":\"" + orderId1 + "\",\"razorpayPaymentId\":\"pay_fake\",\"razorpaySignature\":\"sig_vb_sandbox_" + orderId1 + "\"}"))
                    .andExpect(status().isBadRequest());

            assertEquals("FAILED", paymentRepository.findByRazorpayOrderId(orderId1).orElseThrow().getStatus());

            // Overview must NEVER expose pending payment UI state
            mockMvc.perform(get("/api/v1/founder/subscriptions/overview")
                            .param("startupId", String.valueOf(startup.getId()))
                            .header("Authorization", "Bearer " + token))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.hasPendingPayment").value(false))
                    .andExpect(jsonPath("$.data.hasActiveSubscription").value(false));

            // 2. Pending rows must not leak into user-facing /payments/history
            String orderPending = "order_pending_hidden_" + ts;
            paymentRepository.save(PaymentTransaction.builder()
                    .user(founder).startup(startup)
                    .transactionReference("VB-TXN-PEND-" + ts)
                    .razorpayOrderId(orderPending)
                    .baseAmount(new BigDecimal("999.00"))
                    .taxAmount(new BigDecimal("179.82"))
                    .amount(new BigDecimal("1178.82"))
                    .status("PENDING")
                    .planCode("GROWTH")
                    .billingCycle("MONTHLY")
                    .createdAt(LocalDateTime.now())
                    .build());

            MvcResult histRes = mockMvc.perform(get("/api/v1/payments/history")
                            .param("startupId", String.valueOf(startup.getId()))
                            .header("Authorization", "Bearer " + token))
                    .andExpect(status().isOk())
                    .andReturn();
            JsonNode histArr = objectMapper.readTree(histRes.getResponse().getContentAsString()).path("data");
            assertEquals(1, histArr.size());
            assertEquals("FAILED", histArr.get(0).path("status").asText());

            // 3. Valid HMAC webhook verification activates cleanly & duplicate webhook is idempotent
            String webhookPayload = "{\"event\":\"payment.captured\",\"payload\":{\"payment\":{\"entity\":{\"id\":\"pay_wh_" + ts + "\",\"order_id\":\"" + orderPending + "\"}}}}";
            String whSecret = (razorpayWebhookSecret != null && !razorpayWebhookSecret.isBlank()) ? razorpayWebhookSecret : razorpayKeySecret;
            String whSig = hmacSha256(webhookPayload, whSecret);

            // Forged webhook rejected
            mockMvc.perform(post("/api/v1/payments/webhook")
                            .header("X-Razorpay-Signature", "forged_sig")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(webhookPayload))
                    .andExpect(status().isBadRequest());

            // Authentic webhook accepted -> marks SUCCESS & activates subscription
            mockMvc.perform(post("/api/v1/payments/webhook")
                            .header("X-Razorpay-Signature", whSig)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(webhookPayload))
                    .andExpect(status().isOk());

            PaymentTransaction updated = paymentRepository.findByRazorpayOrderId(orderPending).orElseThrow();
            assertEquals("SUCCESS", updated.getStatus());
            assertNotNull(updated.getInvoiceNumber());

            // Duplicate webhook call -> returns 200 idempotently, no duplicate tx/invoice
            mockMvc.perform(post("/api/v1/payments/webhook")
                            .header("X-Razorpay-Signature", whSig)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(webhookPayload))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data").value("Already processed"));

            assertEquals(2, paymentRepository.findByUserIdAndStartupIdOrderByIdDesc(founderId, startup.getId()).size());
        } finally {
            cleanupFounderAndStartup(founderId, startup.getId());
        }
    }

    @Test
    void pitchDeckStorageValidationAccessControlRevocationAndAuditEnforced() throws Exception {
        long ts = System.currentTimeMillis();
        String pwd = "DeckTest#" + ts;
        AuthDto.AuthResponse founderReg = authService.register(AuthDto.RegisterRequest.builder()
                .email("deck.founder." + ts + "@venturebridge.in").password(pwd).firstName("Neha").lastName("Kulkarni")
                .phone("9876543221").role("FOUNDER").build());
        AuthDto.AuthResponse investorReg = authService.register(AuthDto.RegisterRequest.builder()
                .email("deck.investor." + ts + "@venturebridge.in").password(pwd).firstName("Arjun").lastName("Bose")
                .phone("9876543222").role("INVESTOR").build());
        AuthDto.AuthResponse customerReg = authService.register(AuthDto.RegisterRequest.builder()
                .email("deck.customer." + ts + "@venturebridge.in").password(pwd).firstName("Sita").lastName("Menon")
                .phone("9876543223").role("CUSTOMER").build());

        Long founderId = founderReg.getUser().getId();
        Long investorId = investorReg.getUser().getId();
        Long customerId = customerReg.getUser().getId();
        User founder = userRepository.findById(founderId).orElseThrow();

        Startup startup = startupRepository.save(Startup.builder()
                .founder(founder)
                .name("Confidential Vault Startup " + ts)
                .slug("vault-" + ts)
                .shortDescription("Private pitch deck test startup")
                .industry("AI & DeepTech")
                .fundingStage("Series A")
                .status("ACTIVE")
                .isPublished(true)
                .build());

        try {
            // 1. Reject fake non-PDF content even with .pdf extension
            MockMultipartFile fakePdf = new MockMultipartFile(
                    "file", "fake.pdf", "application/pdf", "Not a real PDF".getBytes(StandardCharsets.UTF_8));
            mockMvc.perform(multipart("/api/v1/founder/startups/" + startup.getId() + "/pitch-decks")
                            .file(fakePdf)
                            .param("title", "Fake Deck")
                            .header("Authorization", "Bearer " + founderReg.getAccessToken()))
                    .andExpect(status().isBadRequest());

            // 2. Reject PDF containing active JavaScript payload
            byte[] jsPdfBytes = ("%PDF-1.4\n1 0 obj\n<< /Type /Catalog /OpenAction << /S /JavaScript /JS (app.alert(1)) >> >>\nendobj\n%%EOF\n")
                    .getBytes(StandardCharsets.US_ASCII);
            MockMultipartFile jsPdf = new MockMultipartFile(
                    "file", "malicious.pdf", "application/pdf", jsPdfBytes);
            mockMvc.perform(multipart("/api/v1/founder/startups/" + startup.getId() + "/pitch-decks")
                            .file(jsPdf)
                            .param("title", "JS Payload")
                            .header("Authorization", "Bearer " + founderReg.getAccessToken()))
                    .andExpect(status().isBadRequest());

            assertEquals(0, documentRepository.findByStartupId(startup.getId()).size());

            // 3. Upload valid PDF -> stores privately + checksum + UPLOAD audit
            byte[] validPdf = ("%PDF-1.4\n1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n2 0 obj\n<< /Type /Pages /Count 0 >>\nendobj\n%%EOF\n")
                    .getBytes(StandardCharsets.US_ASCII);
            MockMultipartFile goodPdf = new MockMultipartFile(
                    "file", "confidential-series-a.pdf", "application/pdf", validPdf);
            MvcResult upRes = mockMvc.perform(multipart("/api/v1/founder/startups/" + startup.getId() + "/pitch-decks")
                            .file(goodPdf)
                            .param("title", "Series A Confidential")
                            .header("Authorization", "Bearer " + founderReg.getAccessToken()))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.sha256Checksum").isNotEmpty())
                    .andReturn();
            JsonNode uploadedData = objectMapper.readTree(upRes.getResponse().getContentAsString()).path("data");
            Long docId = uploadedData.path("id").asLong();

            if (pitchDeckStorageService.isSupabaseConfigured()) {
                assertEquals("SUPABASE", uploadedData.path("storageProvider").asText());
                assertEquals(pitchDeckStorageService.getConfiguredBucketName(), uploadedData.path("storageBucket").asText());
                StartupDocument storedDoc = documentRepository.findById(docId).orElseThrow();
                String signedUrl = pitchDeckStorageService.createShortLivedSignedUrl(storedDoc, 60);
                assertNotNull(signedUrl, "Expected short-lived Supabase signed URL for private pitch deck");
                assertTrue(signedUrl.contains("token="), "Signed URL should carry a time-limited token");
                assertFalse(upRes.getResponse().getContentAsString().contains("storageObjectPath"));
            }

            // 4. Public startup listing never leaks pitch deck metadata
            MvcResult pubRes = mockMvc.perform(get("/api/v1/startups/public/" + startup.getSlug()))
                    .andExpect(status().isOk())
                    .andReturn();
            assertEquals(0, objectMapper.readTree(pubRes.getResponse().getContentAsString()).path("data").path("documents").size());

            // 5. Unauthenticated & Customer & Unapproved Investor denied (403)
            mockMvc.perform(get("/api/v1/pitch-decks/" + docId + "/content"))
                    .andExpect(status().isForbidden());

            mockMvc.perform(get("/api/v1/pitch-decks/" + docId + "/content")
                            .header("Authorization", "Bearer " + customerReg.getAccessToken()))
                    .andExpect(status().isForbidden());

            mockMvc.perform(get("/api/v1/pitch-decks/" + docId + "/content")
                            .header("Authorization", "Bearer " + investorReg.getAccessToken()))
                    .andExpect(status().isForbidden());

            // 6. Investor submits pitch request -> Founder approves -> Investor can preview & download
            MvcResult prRes = mockMvc.perform(post("/api/v1/pitch-requests")
                            .header("Authorization", "Bearer " + investorReg.getAccessToken())
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"startupId\":" + startup.getId() + ",\"notes\":\"Diligence access request\"}"))
                    .andExpect(status().isOk())
                    .andReturn();
            Long reqId = objectMapper.readTree(prRes.getResponse().getContentAsString()).path("data").path("id").asLong();

            mockMvc.perform(post("/api/v1/founder/pitch-requests/" + reqId + "/accept")
                            .header("Authorization", "Bearer " + founderReg.getAccessToken()))
                    .andExpect(status().isOk());

            mockMvc.perform(get("/api/v1/pitch-decks/" + docId + "/content")
                            .header("Authorization", "Bearer " + investorReg.getAccessToken()))
                    .andExpect(status().isOk())
                    .andExpect(header().string("Content-Type", "application/pdf"))
                    .andExpect(header().string("X-Content-Type-Options", "nosniff"));

            // 7. Founder revokes access -> Investor immediately blocked (403) & audit log records revocation
            mockMvc.perform(post("/api/v1/founder/pitch-requests/" + reqId + "/revoke")
                            .param("reason", "NDA period ended")
                            .header("Authorization", "Bearer " + founderReg.getAccessToken()))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.status").value("REVOKED"));

            mockMvc.perform(get("/api/v1/pitch-decks/" + docId + "/content")
                            .header("Authorization", "Bearer " + investorReg.getAccessToken()))
                    .andExpect(status().isForbidden());

            MvcResult auditRes = mockMvc.perform(get("/api/v1/founder/startups/" + startup.getId() + "/pitch-decks/audit-logs")
                            .header("Authorization", "Bearer " + founderReg.getAccessToken()))
                    .andExpect(status().isOk())
                    .andReturn();
            String auditJson = auditRes.getResponse().getContentAsString();
            assertTrue(auditJson.contains("ACCESS_GRANTED"));
            assertTrue(auditJson.contains("ACCESS_REVOKED"));
            assertTrue(auditJson.contains("ACCESS_DENIED"));
        } finally {
            List<StartupDocument> docs = documentRepository.findByStartupId(startup.getId());
            for (StartupDocument d : docs) {
                try {
                    mockMvc.perform(delete("/api/v1/founder/startups/" + startup.getId() + "/pitch-decks/" + d.getId())
                                    .param("permanent", "true")
                                    .header("Authorization", "Bearer " + founderReg.getAccessToken()));
                } catch (Exception ignored) {
                }
            }
            cleanupFounderAndStartup(founderId, startup.getId());
            deleteUserOnly(investorId);
            deleteUserOnly(customerId);
        }
    }

    private void cleanupFounderAndStartup(Long founderId, Long startupId) {
        if (startupId != null) {
            jdbcTemplate.update("DELETE FROM pitch_deck_access_logs WHERE startup_id = ?", startupId);
            jdbcTemplate.update("DELETE FROM pitch_requests WHERE startup_id = ?", startupId);
            jdbcTemplate.update("DELETE FROM payment_transactions WHERE startup_id = ?", startupId);
            jdbcTemplate.update("DELETE FROM subscriptions WHERE startup_id = ?", startupId);
            jdbcTemplate.update("DELETE FROM startup_documents WHERE startup_id = ?", startupId);
            jdbcTemplate.update("DELETE FROM startups WHERE id = ?", startupId);
        }
        deleteUserOnly(founderId);
    }

    private void deleteUserOnly(Long userId) {
        if (userId == null) return;
        jdbcTemplate.update("DELETE FROM notifications WHERE user_id = ?", userId);
        jdbcTemplate.update("DELETE FROM refresh_tokens WHERE user_id = ?", userId);
        jdbcTemplate.update("DELETE FROM founder_profiles WHERE user_id = ?", userId);
        jdbcTemplate.update("DELETE FROM investor_profiles WHERE user_id = ?", userId);
        jdbcTemplate.update("DELETE FROM customer_profiles WHERE user_id = ?", userId);
        jdbcTemplate.update("DELETE FROM user_roles WHERE user_id = ?", userId);
        jdbcTemplate.update("DELETE FROM users WHERE id = ?", userId);
    }

    private String hmacSha256(String payload, String secret) throws Exception {
        Mac sha256Hmac = Mac.getInstance("HmacSHA256");
        sha256Hmac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
        byte[] hash = sha256Hmac.doFinal(payload.getBytes(StandardCharsets.UTF_8));
        StringBuilder sb = new StringBuilder();
        for (byte b : hash) {
            String hex = Integer.toHexString(0xff & b);
            if (hex.length() == 1) sb.append('0');
            sb.append(hex);
        }
        return sb.toString();
    }
}
