package com.venturebridge;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.venturebridge.modules.auth.AuthDto;
import com.venturebridge.modules.auth.AuthService;
import com.venturebridge.modules.idea.IdeaSubmissionStatus;
import com.venturebridge.modules.payment.PaymentAuditLogRepository;
import com.venturebridge.modules.payment.PaymentTransaction;
import com.venturebridge.modules.payment.PaymentTransactionRepository;
import com.venturebridge.modules.product.Product;
import com.venturebridge.modules.product.ProductRepository;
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
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.math.BigDecimal;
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
    private ProductRepository productRepository;

    @Autowired
    private StartupDocumentRepository documentRepository;

    @Autowired
    private PaymentTransactionRepository paymentRepository;

    @Autowired
    private PaymentAuditLogRepository paymentAuditLogRepository;

    @Autowired
    private SubscriptionPlanRepository planRepository;

    @Autowired
    private RoleRepository roleRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Test
    void manualSubscriptionRequestAndAdminPaymentConfirmationLifecycle() throws Exception {
        long ts = System.currentTimeMillis();
        String pwd = "PayTest#" + ts;
        String email = "pay.founder." + ts + "@venturebridge.in";
        AuthDto.AuthResponse reg = authService.register(AuthDto.RegisterRequest.builder()
                .email(email).password(pwd).firstName("Rohan").lastName("Kapoor")
                .phone("9876543219").role("FOUNDER").build());
        Long founderId = reg.getUser().getId();
        User founder = userRepository.findById(founderId).orElseThrow();
        String founderToken = reg.getAccessToken();

        // Admin user to verify Admin billing confirmation & user consolidation
        Role adminRole = roleRepository.findByName(RoleName.ROLE_ADMIN)
                .orElseGet(() -> roleRepository.save(Role.builder().name(RoleName.ROLE_ADMIN).build()));
        User adminUser = userRepository.save(User.builder()
                .email("pay.admin." + ts + "@venturebridge.in")
                .password(passwordEncoder.encode(pwd))
                .firstName("Billing").lastName("Admin")
                .phone("9876543218")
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

        Startup startup = startupRepository.save(Startup.builder()
                .founder(founder)
                .name("ManualPay Startup " + ts)
                .slug("manualpay-" + ts)
                .shortDescription("Manual subscription lifecycle test")
                .industry("FinTech")
                .fundingStage("Seed")
                .status("ACTIVE")
                .isPublished(true)
                .build());

        try {
            // 1. Founder submits 5-step upgrade request -> PENDING_PAYMENT & PENDING (never auto-activated)
            MvcResult reqRes = mockMvc.perform(post("/api/v1/founder/subscriptions/request")
                            .header("Authorization", "Bearer " + founderToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("""
                                {
                                  "startupId": %d,
                                  "planCode": "GROWTH",
                                  "billingCycle": "MONTHLY",
                                  "customerName": "Rohan Kapoor",
                                  "customerEmail": "%s",
                                  "customerPhone": "9876543219",
                                  "gstin": "29ABCDE1234F1Z5",
                                  "notes": "Bank NEFT planned"
                                }
                                """.formatted(startup.getId(), email)))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.subscriptionStatus").value("PENDING_PAYMENT"))
                    .andExpect(jsonPath("$.data.paymentStatus").value("PENDING"))
                    .andReturn();

            JsonNode reqData = objectMapper.readTree(reqRes.getResponse().getContentAsString()).path("data");
            long txId = reqData.path("paymentTransactionId").asLong();
            assertTrue(txId > 0);
            assertTrue(reqData.path("requestReference").asText().startsWith("VB-REQ-"));

            // Overview shows pending request & NO active paid subscription yet
            mockMvc.perform(get("/api/v1/founder/subscriptions/overview")
                            .param("startupId", String.valueOf(startup.getId()))
                            .header("Authorization", "Bearer " + founderToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.hasPendingPayment").value(true))
                    .andExpect(jsonPath("$.data.hasActiveSubscription").value(false));

            // Founder cannot access admin payment confirmation
            mockMvc.perform(post("/api/v1/admin/billing/payments/" + txId + "/confirm")
                            .header("Authorization", "Bearer " + founderToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"paymentMethod\":\"UPI\",\"externalReference\":\"UTR123456\"}"))
                    .andExpect(status().isForbidden());

            // Legacy payment verification endpoint does not simulate activation
            mockMvc.perform(post("/api/v1/payments/verify")
                            .header("Authorization", "Bearer " + founderToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"razorpayOrderId\":\"fake\",\"razorpayPaymentId\":\"pay_fake\",\"razorpaySignature\":\"sig_fake\"}"))
                    .andExpect(status().isBadRequest());

            // 2. Admin reviews pending requests & confirms payment -> PAID + ACTIVE subscription + audit log
            mockMvc.perform(get("/api/v1/admin/billing/pending-requests")
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isOk());

            mockMvc.perform(post("/api/v1/admin/billing/payments/" + txId + "/confirm")
                            .header("Authorization", "Bearer " + adminToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("""
                                {
                                  "paymentMethod": "NEFT",
                                  "externalReference": "UTR-HDFC-%d",
                                  "notes": "Verified against HDFC settlement"
                                }
                                """.formatted(ts)))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.status").value("PAID"));

            PaymentTransaction updated = paymentRepository.findById(txId).orElseThrow();
            assertEquals("PAID", updated.getStatus());
            assertNotNull(updated.getInvoiceNumber());
            assertFalse(paymentAuditLogRepository.findByPaymentTransactionIdOrderByCreatedAtDesc(txId).isEmpty());

            // Overview now reflects active Growth subscription
            mockMvc.perform(get("/api/v1/founder/subscriptions/overview")
                            .param("startupId", String.valueOf(startup.getId()))
                            .header("Authorization", "Bearer " + founderToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.hasActiveSubscription").value(true))
                    .andExpect(jsonPath("$.data.hasPendingPayment").value(false));

            // 3. Duplicate confirmation must be rejected (400)
            mockMvc.perform(post("/api/v1/admin/billing/payments/" + txId + "/confirm")
                            .header("Authorization", "Bearer " + adminToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"paymentMethod\":\"NEFT\",\"externalReference\":\"DUP\"}"))
                    .andExpect(status().isBadRequest());

            // 4. Consolidated Admin User Management lists & filters the founder
            mockMvc.perform(get("/api/v1/admin/users")
                            .param("role", "FOUNDER")
                            .param("search", email)
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.content[0].email").value(email));
        } finally {
            cleanupFounderAndStartup(founderId, startup.getId());
            deleteUserOnly(adminUser.getId());
        }
    }

    @Test
    void customerEnquiryAndProcurementRfpEnforceIsolationAndMetadata() throws Exception {
        long ts = System.currentTimeMillis();
        String pwd = "CustTest#" + ts;

        AuthDto.AuthResponse founderReg = authService.register(AuthDto.RegisterRequest.builder()
                .email("enq.founder." + ts + "@venturebridge.in").password(pwd).firstName("Vikram").lastName("Mehta")
                .phone("9876543230").role("FOUNDER").build());
        AuthDto.AuthResponse custAReg = authService.register(AuthDto.RegisterRequest.builder()
                .email("enq.custa." + ts + "@venturebridge.in").password(pwd).firstName("Ananya").lastName("Rao")
                .phone("9876543231").role("CUSTOMER").build());
        AuthDto.AuthResponse custBReg = authService.register(AuthDto.RegisterRequest.builder()
                .email("enq.custb." + ts + "@venturebridge.in").password(pwd).firstName("Karan").lastName("Shah")
                .phone("9876543232").role("CUSTOMER").build());

        User founder = userRepository.findById(founderReg.getUser().getId()).orElseThrow();
        Startup startup = startupRepository.save(Startup.builder()
                .founder(founder)
                .name("BharatCloud SaaS " + ts)
                .slug("bharatcloud-" + ts)
                .shortDescription("Enterprise compliance automation")
                .industry("Enterprise SaaS")
                .fundingStage("Series A")
                .status("ACTIVE")
                .isPublished(true)
                .build());

        Product product = productRepository.save(Product.builder()
                .startup(startup)
                .name("CompliancePulse Pro " + ts)
                .description("Automated GST & DPDP compliance workflow engine")
                .pricingModel("Subscription")
                .startingPrice(new BigDecimal("19999.00"))
                .isActive(true)
                .build());

        try {
            // 1. Customer A submits product enquiry with subject
            MvcResult enqPost = mockMvc.perform(post("/api/v1/customer/enquiries")
                            .header("Authorization", "Bearer " + custAReg.getAccessToken())
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("""
                                {
                                  "startupId": %d,
                                  "productId": %d,
                                  "subject": "Enterprise SLA & SSO enquiry",
                                  "message": "Need 100 enterprise seats with SAML SSO."
                                }
                                """.formatted(startup.getId(), product.getId())))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.startupName").value("BharatCloud SaaS " + ts))
                    .andExpect(jsonPath("$.data.productName").value("CompliancePulse Pro " + ts))
                    .andExpect(jsonPath("$.data.subject").value("Enterprise SLA & SSO enquiry"))
                    .andReturn();
            long enqId = objectMapper.readTree(enqPost.getResponse().getContentAsString()).path("data").path("id").asLong();

            // Customer A list returns eager startup/product names (never fallback strings)
            mockMvc.perform(get("/api/v1/customer/enquiries")
                            .header("Authorization", "Bearer " + custAReg.getAccessToken()))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data[0].startupName").value("BharatCloud SaaS " + ts))
                    .andExpect(jsonPath("$.data[0].productName").value("CompliancePulse Pro " + ts));

            // Customer B cannot read Customer A's enquiry (403)
            mockMvc.perform(get("/api/v1/customer/enquiries/" + enqId)
                            .header("Authorization", "Bearer " + custBReg.getAccessToken()))
                    .andExpect(status().isForbidden());

            // 2. Customer A publishes RFP & Customer B is isolated (403)
            MvcResult rfpPost = mockMvc.perform(post("/api/v1/customer/procurement-queries")
                            .header("Authorization", "Bearer " + custAReg.getAccessToken())
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("""
                                {
                                  "subject": "Pan-India GST Reconciliation RFP",
                                  "category": "ENTERPRISE_SAAS",
                                  "startupId": %d,
                                  "productId": %d,
                                  "description": "Looking for multi-GSTIN automated filing integration.",
                                  "quantity": "150 branches",
                                  "budgetInr": 650000,
                                  "timeline": "45 days"
                                }
                                """.formatted(startup.getId(), product.getId())))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.subject").value("Pan-India GST Reconciliation RFP"))
                    .andExpect(jsonPath("$.data.startupName").value("BharatCloud SaaS " + ts))
                    .andReturn();
            long rfpId = objectMapper.readTree(rfpPost.getResponse().getContentAsString()).path("data").path("id").asLong();

            mockMvc.perform(get("/api/v1/customer/procurement-queries")
                            .header("Authorization", "Bearer " + custAReg.getAccessToken()))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data[0].id").value(rfpId));

            mockMvc.perform(get("/api/v1/customer/procurement-queries/" + rfpId)
                            .header("Authorization", "Bearer " + custBReg.getAccessToken()))
                    .andExpect(status().isForbidden());
        } finally {
            jdbcTemplate.update("DELETE FROM procurement_queries WHERE customer_id IN (?, ?)",
                    custAReg.getUser().getId(), custBReg.getUser().getId());
            jdbcTemplate.update("DELETE FROM enquiries WHERE sender_id IN (?, ?)",
                    custAReg.getUser().getId(), custBReg.getUser().getId());
            cleanupFounderAndStartup(founderReg.getUser().getId(), startup.getId());
            deleteUserOnly(custAReg.getUser().getId());
            deleteUserOnly(custBReg.getUser().getId());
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
            jdbcTemplate.update("DELETE FROM payment_audit_logs WHERE payment_transaction_id IN (SELECT id FROM payment_transactions WHERE startup_id = ?)", startupId);
            jdbcTemplate.update("DELETE FROM pitch_deck_access_logs WHERE startup_id = ?", startupId);
            jdbcTemplate.update("DELETE FROM pitch_requests WHERE startup_id = ?", startupId);
            jdbcTemplate.update("DELETE FROM products WHERE startup_id = ?", startupId);
            jdbcTemplate.update("DELETE FROM payment_transactions WHERE startup_id = ?", startupId);
            jdbcTemplate.update("DELETE FROM subscriptions WHERE startup_id = ?", startupId);
            jdbcTemplate.update("DELETE FROM startup_documents WHERE startup_id = ?", startupId);
            jdbcTemplate.update("DELETE FROM startups WHERE id = ?", startupId);
        }
        deleteUserOnly(founderId);
    }

    private void deleteUserOnly(Long userId) {
        if (userId == null) return;
        jdbcTemplate.update("DELETE FROM payment_audit_logs WHERE actor_user_id = ?", userId);
        jdbcTemplate.update("DELETE FROM notifications WHERE user_id = ?", userId);
        jdbcTemplate.update("DELETE FROM refresh_tokens WHERE user_id = ?", userId);
        jdbcTemplate.update("DELETE FROM founder_profiles WHERE user_id = ?", userId);
        jdbcTemplate.update("DELETE FROM investor_profiles WHERE user_id = ?", userId);
        jdbcTemplate.update("DELETE FROM customer_profiles WHERE user_id = ?", userId);
        jdbcTemplate.update("DELETE FROM user_roles WHERE user_id = ?", userId);
        jdbcTemplate.update("DELETE FROM users WHERE id = ?", userId);
    }
}
