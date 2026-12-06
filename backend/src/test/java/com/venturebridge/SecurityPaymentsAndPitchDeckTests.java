package com.venturebridge;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.venturebridge.modules.auth.AuthDto;
import com.venturebridge.modules.auth.AuthService;
import com.venturebridge.modules.idea.IdeaSubmissionStatus;
import com.venturebridge.modules.payment.PaymentTransaction;
import com.venturebridge.modules.payment.PaymentTransactionRepository;
import com.venturebridge.modules.startup.Startup;
import com.venturebridge.modules.startup.StartupDocumentRepository;
import com.venturebridge.modules.startup.StartupRepository;
import com.venturebridge.modules.subscription.SubscriptionPlanRepository;
import com.venturebridge.modules.user.Role;
import com.venturebridge.modules.user.RoleName;
import com.venturebridge.modules.user.RoleRepository;
import com.venturebridge.modules.user.User;
import com.venturebridge.modules.user.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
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
    private RoleRepository roleRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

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
    void startupIdeaLifecycleEnforcesRbacOwnershipApprovalAndCustomerPrivacy() throws Exception {
        long ts = System.currentTimeMillis();
        String pwd = "IdeaTest#" + ts;
        AuthDto.AuthResponse founderReg = authService.register(AuthDto.RegisterRequest.builder()
                .email("idea.founder." + ts + "@venturebridge.in").password(pwd).firstName("Neha").lastName("Kulkarni")
                .phone("9876543221").role("FOUNDER").build());
        AuthDto.AuthResponse otherFounderReg = authService.register(AuthDto.RegisterRequest.builder()
                .email("idea.other." + ts + "@venturebridge.in").password(pwd).firstName("Vikram").lastName("Desai")
                .phone("9876543224").role("FOUNDER").build());
        AuthDto.AuthResponse investorReg = authService.register(AuthDto.RegisterRequest.builder()
                .email("idea.investor." + ts + "@venturebridge.in").password(pwd).firstName("Arjun").lastName("Bose")
                .phone("9876543222").role("INVESTOR").build());
        AuthDto.AuthResponse customerReg = authService.register(AuthDto.RegisterRequest.builder()
                .email("idea.customer." + ts + "@venturebridge.in").password(pwd).firstName("Sita").lastName("Menon")
                .phone("9876543223").role("CUSTOMER").build());

        Role adminRole = roleRepository.findByName(RoleName.ROLE_ADMIN)
                .orElseGet(() -> roleRepository.save(Role.builder().name(RoleName.ROLE_ADMIN).build()));
        User adminUser = userRepository.save(User.builder()
                .email("idea.admin." + ts + "@venturebridge.in")
                .password(passwordEncoder.encode(pwd))
                .firstName("Admin").lastName("Reviewer")
                .phone("9876543225")
                .primaryRole("ROLE_ADMIN")
                .isVerified(true)
                .isActive(true)
                .roles(java.util.Collections.singleton(adminRole))
                .build());
        String adminToken = objectMapper.readTree(
                mockMvc.perform(post("/api/v1/auth/login")
                                .contentType(MediaType.APPLICATION_JSON)
                                .content("{\"email\":\"" + adminUser.getEmail() + "\",\"password\":\"" + pwd + "\"}"))
                        .andExpect(status().isOk())
                        .andReturn().getResponse().getContentAsString()
        ).path("data").path("accessToken").asText();

        Long ideaId = null;
        try {
            // 1. Founder saves DRAFT startup idea
            String draftPayload = """
                    {
                      "startupName": "BharatGrid AI %d",
                      "tagline": "Autonomous energy dispatch for industrial microgrids",
                      "industry": "CleanTech & EV",
                      "category": "B2B SaaS",
                      "startupStage": "Seed Round",
                      "location": "Bengaluru",
                      "overview": "Real-time AI balancing solar, battery, and DG sets for MSME plants.",
                      "problemStatement": "MSME factories face costly diesel backup switches and demand penalties.",
                      "proposedSolution": "Predictive load orchestration controller paired with edge telemetry.",
                      "targetCustomers": "Tier-1 manufacturing plants in India",
                      "revenueModel": "Annual SaaS + Per-kWh optimization fee",
                      "investmentRequired": true,
                      "investmentAmount": 25000000,
                      "fundUtilization": "Hardware pilots and engineering hiring",
                      "preferredInvestorType": "Climate & DeepTech Seed VC",
                      "fundingStage": "Seed Round",
                      "submitNow": false
                    }
                    """.formatted(ts);

            MvcResult createRes = mockMvc.perform(post("/api/v1/founder/ideas")
                            .header("Authorization", "Bearer " + founderReg.getAccessToken())
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(draftPayload))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.submissionStatus").value(IdeaSubmissionStatus.DRAFT.name()))
                    .andReturn();
            ideaId = objectMapper.readTree(createRes.getResponse().getContentAsString()).path("data").path("id").asLong();

            // 2. Ownership & Approval gating
            mockMvc.perform(get("/api/v1/founder/ideas/" + ideaId)
                            .header("Authorization", "Bearer " + otherFounderReg.getAccessToken()))
                    .andExpect(status().isForbidden());
            mockMvc.perform(get("/api/v1/investor/ideas/" + ideaId)
                            .header("Authorization", "Bearer " + investorReg.getAccessToken()))
                    .andExpect(status().isForbidden());

            // 3. Submit -> Admin rejects -> Founder resubmits -> Admin approves
            mockMvc.perform(post("/api/v1/founder/ideas/" + ideaId + "/submit")
                            .header("Authorization", "Bearer " + founderReg.getAccessToken()))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.submissionStatus").value("SUBMITTED"));

            mockMvc.perform(put("/api/v1/admin/ideas/" + ideaId + "/review")
                            .header("Authorization", "Bearer " + adminToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"decision\":\"REJECTED\",\"feedback\":\"Please clarify pilot unit economics.\"}"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.submissionStatus").value("REJECTED"));

            mockMvc.perform(post("/api/v1/founder/ideas/" + ideaId + "/submit")
                            .header("Authorization", "Bearer " + founderReg.getAccessToken()))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.submissionStatus").value("SUBMITTED"));

            mockMvc.perform(put("/api/v1/admin/ideas/" + ideaId + "/review")
                            .header("Authorization", "Bearer " + adminToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"decision\":\"APPROVED\",\"feedback\":\"Approved for deal room discovery.\"}"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.submissionStatus").value("APPROVED"));

            // 4. Investor sees full approved idea (list & detail, including INR investment requirement) & expresses interest
            mockMvc.perform(get("/api/v1/investor/ideas")
                            .header("Authorization", "Bearer " + investorReg.getAccessToken()))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true));

            mockMvc.perform(get("/api/v1/investor/ideas/" + ideaId)
                            .header("Authorization", "Bearer " + investorReg.getAccessToken()))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.investmentAmount").value(25000000));

            mockMvc.perform(post("/api/v1/investor/ideas/" + ideaId + "/interest")
                            .header("Authorization", "Bearer " + investorReg.getAccessToken())
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"notes\":\"Interested in pilot metrics.\"}"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.hasExpressedInterest").value(true));

            // 5. Customer sees approved idea list & detail WITHOUT internal investment details
            MvcResult custListRes = mockMvc.perform(get("/api/v1/customer/ideas")
                            .header("Authorization", "Bearer " + customerReg.getAccessToken()))
                    .andExpect(status().isOk())
                    .andReturn();
            assertFalse(custListRes.getResponse().getContentAsString().contains("investmentAmount"));

            MvcResult custRes = mockMvc.perform(get("/api/v1/customer/ideas/" + ideaId)
                            .header("Authorization", "Bearer " + customerReg.getAccessToken()))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.startupName").value("BharatGrid AI " + ts))
                    .andReturn();
            String custJson = custRes.getResponse().getContentAsString();
            assertFalse(custJson.contains("investmentAmount"));
            assertFalse(custJson.contains("fundUtilization"));

            // 6. Removed messaging endpoint returns 404
            mockMvc.perform(get("/api/v1/messages/conversations")
                            .header("Authorization", "Bearer " + investorReg.getAccessToken()))
                    .andExpect(status().isNotFound());
        } finally {
            if (ideaId != null) {
                jdbcTemplate.update("DELETE FROM startup_idea_interests WHERE idea_id = ?", ideaId);
                jdbcTemplate.update("DELETE FROM startup_ideas WHERE id = ?", ideaId);
            }
            deleteUserOnly(founderReg.getUser().getId());
            deleteUserOnly(otherFounderReg.getUser().getId());
            deleteUserOnly(investorReg.getUser().getId());
            deleteUserOnly(customerReg.getUser().getId());
            deleteUserOnly(adminUser.getId());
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
