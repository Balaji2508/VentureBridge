package com.venturebridge.config;

import com.venturebridge.modules.appointment.Appointment;
import com.venturebridge.modules.appointment.AppointmentRepository;
import com.venturebridge.modules.appointment.AppointmentStatus;
import com.venturebridge.modules.appointment.AppointmentType;
import com.venturebridge.modules.customer.CustomerProfile;
import com.venturebridge.modules.customer.CustomerProfileRepository;
import com.venturebridge.modules.customer.Enquiry;
import com.venturebridge.modules.customer.EnquiryRepository;
import com.venturebridge.modules.founder.FounderProfile;
import com.venturebridge.modules.founder.FounderProfileRepository;
import com.venturebridge.modules.investor.InvestorProfile;
import com.venturebridge.modules.investor.InvestorProfileRepository;
import com.venturebridge.modules.product.Product;
import com.venturebridge.modules.product.ProductRepository;
import com.venturebridge.modules.startup.*;
import com.venturebridge.modules.subscription.Subscription;
import com.venturebridge.modules.subscription.SubscriptionPlan;
import com.venturebridge.modules.subscription.SubscriptionPlanRepository;
import com.venturebridge.modules.subscription.SubscriptionRepository;
import com.venturebridge.modules.user.Role;
import com.venturebridge.modules.user.RoleName;
import com.venturebridge.modules.user.RoleRepository;
import com.venturebridge.modules.user.User;
import com.venturebridge.modules.user.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Collections;
import java.util.HashSet;

@Slf4j
@Component
@RequiredArgsConstructor
public class DatabaseSeeder {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;
    private final FounderProfileRepository founderProfileRepository;
    private final InvestorProfileRepository investorProfileRepository;
    private final CustomerProfileRepository customerProfileRepository;
    private final StartupRepository startupRepository;
    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;
    private final AppointmentRepository appointmentRepository;
    private final SavedStartupRepository savedStartupRepository;
    private final EnquiryRepository enquiryRepository;
    private final SubscriptionRepository subscriptionRepository;
    private final SubscriptionPlanRepository planRepository;
    private final JdbcTemplate jdbcTemplate;

    @Value("${app.admin.email:admin@venturebridge.com}")
    private String adminEmail;

    @Value("${app.admin.password:}")
    private String adminPassword;

    @Value("${app.demo.seed-password:}")
    private String demoSeedPassword;

    @EventListener(ApplicationReadyEvent.class)
    @Transactional
    public void seedDatabase() {
        log.info("Checking database initialization...");

        // 1. Roles
        Role founderRole = roleRepository.findByName(RoleName.ROLE_FOUNDER)
                .orElseGet(() -> roleRepository.save(Role.builder().name(RoleName.ROLE_FOUNDER).build()));
        Role investorRole = roleRepository.findByName(RoleName.ROLE_INVESTOR)
                .orElseGet(() -> roleRepository.save(Role.builder().name(RoleName.ROLE_INVESTOR).build()));
        Role customerRole = roleRepository.findByName(RoleName.ROLE_CUSTOMER)
                .orElseGet(() -> roleRepository.save(Role.builder().name(RoleName.ROLE_CUSTOMER).build()));
        Role adminRole = roleRepository.findByName(RoleName.ROLE_ADMIN)
                .orElseGet(() -> roleRepository.save(Role.builder().name(RoleName.ROLE_ADMIN).build()));

        // 2. Subscription Plans (Seed configurable demo pricing: Starter ₹499, Growth ₹999, Premium ₹1,999)
        SubscriptionPlan starterPlan = planRepository.findByCode("STARTER").orElse(null);
        if (starterPlan == null) {
            starterPlan = planRepository.save(SubscriptionPlan.builder()
                    .name("Starter Plan")
                    .code("STARTER")
                    .priceMonthly(new BigDecimal("499.00"))
                    .priceAnnual(new BigDecimal("4990.00"))
                    .maxStartups(1)
                    .maxAppointmentsPerMonth(5)
                    .customerDiscoveryEnabled(true)
                    .analyticsEnabled(false)
                    .isActive(true)
                    .build());
        }

        SubscriptionPlan growthPlan = planRepository.findByCode("GROWTH").orElse(null);
        if (growthPlan == null) {
            growthPlan = planRepository.save(SubscriptionPlan.builder()
                    .name("Growth Plan")
                    .code("GROWTH")
                    .priceMonthly(new BigDecimal("999.00"))
                    .priceAnnual(new BigDecimal("9990.00"))
                    .maxStartups(3)
                    .maxAppointmentsPerMonth(20)
                    .customerDiscoveryEnabled(true)
                    .analyticsEnabled(true)
                    .isActive(true)
                    .build());
        }

        SubscriptionPlan premiumPlan = planRepository.findByCode("PREMIUM").orElse(null);
        if (premiumPlan == null) {
            premiumPlan = planRepository.save(SubscriptionPlan.builder()
                    .name("Premium Plan")
                    .code("PREMIUM")
                    .priceMonthly(new BigDecimal("1999.00"))
                    .priceAnnual(new BigDecimal("19990.00"))
                    .maxStartups(10)
                    .maxAppointmentsPerMonth(100)
                    .customerDiscoveryEnabled(true)
                    .analyticsEnabled(true)
                    .isActive(true)
                    .build());
        }
        log.info("Subscription plans initialized: Starter (₹499), Growth (₹999), Premium (₹1,999)");

        // 2. Admin User
        if (!userRepository.existsByEmail(adminEmail)) {
            if (adminPassword == null || adminPassword.isBlank()) {
                log.warn("Skipping initial SuperAdmin seed because ADMIN_PASSWORD is not configured.");
            } else {
                User admin = User.builder()
                        .email(adminEmail)
                        .password(passwordEncoder.encode(adminPassword))
                        .firstName("Balaji")
                        .lastName("Sundararajan")
                        .phone("+91 94440 99999")
                        .state("Tamil Nadu")
                        .city("Chennai")
                        .pincode("600001")
                        .businessAddress("Tidel Park, Rajiv Gandhi Salai, Chennai, Tamil Nadu 600113")
                        .gstin("33AABCV1111B1Z3")
                        .primaryRole("ROLE_ADMIN")
                        .isVerified(true)
                        .isActive(true)
                        .roles(new HashSet<>(Collections.singletonList(adminRole)))
                        .build();
                userRepository.save(admin);
                log.info("SuperAdmin account seeded for {}", adminEmail);
            }
        }

        // 3. Founder User & Startup
        if (!userRepository.existsByEmail("founder@venturebridge.com")) {
            if (demoSeedPassword == null || demoSeedPassword.isBlank()) {
                log.info("Skipping demo Founder seed (DEMO_SEED_PASSWORD not configured).");
            } else {
            User founder = User.builder()
                    .email("founder@venturebridge.com")
                    .password(passwordEncoder.encode(demoSeedPassword))
                    .firstName("Alex")
                    .lastName("Mercer")
                    .phone("+91 98450 12345")
                    .state("Karnataka")
                    .city("Bengaluru")
                    .pincode("560001")
                    .businessAddress("Indiranagar 100 Feet Road, Bengaluru, Karnataka 560038")
                    .gstin("29ABCDE1234F1Z5")
                    .primaryRole("ROLE_FOUNDER")
                    .isVerified(true)
                    .isActive(true)
                    .roles(new HashSet<>(Collections.singletonList(founderRole)))
                    .build();
            final User savedFounder = userRepository.save(founder);

            FounderProfile founderProfile = FounderProfile.builder()
                    .user(savedFounder)
                    .bio("Indian deeptech entrepreneur with 8+ years building enterprise AI solutions in Bengaluru.")
                    .location("Bengaluru, Karnataka")
                    .state("Karnataka")
                    .city("Bengaluru")
                    .pincode("560001")
                    .gstin("29ABCDE1234F1Z5")
                    .linkedinUrl("https://linkedin.com/in/alexmercer-india")
                    .totalFundingRaised(new BigDecimal("12000000.00")) // ₹1.2 Crores
                    .experienceYears(8)
                    .build();
            founderProfileRepository.save(founderProfile);

            // Assign Growth Plan
            planRepository.findByCode("GROWTH").ifPresent(plan -> {
                Subscription sub = Subscription.builder()
                        .user(savedFounder)
                        .plan(plan)
                        .billingCycle("ANNUAL")
                        .startDate(LocalDateTime.now())
                        .endDate(LocalDateTime.now().plusYears(1))
                        .status("ACTIVE")
                        .autoRenew(true)
                        .build();
                subscriptionRepository.save(sub);
            });

            // Seed Startups
            Category aiCategory = categoryRepository.findBySlug("ai-deeptech").orElse(null);
            Category fintechCategory = categoryRepository.findBySlug("fintech").orElse(null);

            Startup startup1 = Startup.builder()
                    .founder(savedFounder)
                    .category(aiCategory)
                    .name("NexaAI Technologies")
                    .slug("nexa-ai-technologies")
                    .shortDescription("Autonomous AI workflow orchestrator for Indian BFSI & enterprise contracts.")
                    .fullDescription("NexaAI delivers enterprise-grade lightweight language models tailored for Indian corporate compliance, DPDP Act audits, and procurement. Proven 4x acceleration in contract review turnaround.")
                    .industry("AI & DeepTech")
                    .website("https://nexaai.demo")
                    .foundingYear(2023)
                    .headquarters("Bengaluru, Karnataka")
                    .state("Karnataka")
                    .city("Bengaluru")
                    .pincode("560001")
                    .teamSize(14)
                    .businessModel("B2B SaaS")
                    .targetMarket("Enterprise Legal, Fintech & Banks")
                    .fundingStage("Series A")
                    .fundingAmountRequired(new BigDecimal("45000000.00")) // ₹4.5 Crores
                    .currentTraction("₹78 Lakhs ARR • 240% YoY Growth in BFSI")
                    .valuation(new BigDecimal("180000000.00"))           // ₹18 Crores
                    .isVerified(true)
                    .isFeatured(true)
                    .isPublished(true)
                    .build();
            startup1 = startupRepository.save(startup1);

            // Seed Product
            Product product1 = Product.builder()
                    .startup(startup1)
                    .category(aiCategory)
                    .name("NexaContract Copilot")
                    .tagline("Autonomous legal contract audit and risk heat-mapping.")
                    .description("Seamlessly parses 500-page master service agreements in under 3 seconds with zero data egress outside your enterprise private cloud.")
                    .pricingModel("Annual Enterprise License")
                    .startingPrice(new BigDecimal("49000.00")) // ₹49,000 / Year
                    .isActive(true)
                    .build();
            productRepository.save(product1);

            Startup startup2 = Startup.builder()
                    .founder(savedFounder)
                    .category(fintechCategory)
                    .name("FinFlow Bharat")
                    .slug("finflow-bharat")
                    .shortDescription("Real-time UPI reconciliation, treasury management, and multi-bank FX for Indian exporters.")
                    .fullDescription("FinFlow Bharat automates multi-currency liquidity pooling, instant FX hedging, and NPCI / RBI regulatory reporting across domestic and international trade routes.")
                    .industry("FinTech")
                    .website("https://finflowbharat.demo")
                    .foundingYear(2024)
                    .headquarters("Mumbai, Maharashtra")
                    .state("Maharashtra")
                    .city("Mumbai")
                    .pincode("400051")
                    .teamSize(9)
                    .businessModel("Transaction Fee + SaaS")
                    .targetMarket("Indian Exporters & Mid-Market Corporates")
                    .fundingStage("Seed Round")
                    .fundingAmountRequired(new BigDecimal("28000000.00")) // ₹2.8 Crores
                    .currentTraction("₹52 Lakhs ARR • 14 Banks Connected")
                    .valuation(new BigDecimal("120000000.00"))          // ₹12 Crores
                    .isVerified(true)
                    .isFeatured(true)
                    .isPublished(true)
                    .build();
            startupRepository.save(startup2);
            log.info("Founder demo account seeded: founder@venturebridge.com");
            }
        }

        // 4. Investor User
        if (!userRepository.existsByEmail("investor@venturebridge.com")) {
            if (demoSeedPassword == null || demoSeedPassword.isBlank()) {
                log.info("Skipping demo Investor seed (DEMO_SEED_PASSWORD not configured).");
            } else {
            User investor = User.builder()
                    .email("investor@venturebridge.com")
                    .password(passwordEncoder.encode(demoSeedPassword))
                    .firstName("Clara")
                    .lastName("Sterling")
                    .phone("+91 98200 54321")
                    .state("Maharashtra")
                    .city("Mumbai")
                    .pincode("400051")
                    .businessAddress("Bandra Kurla Complex (BKC), Mumbai, Maharashtra 400051")
                    .gstin("27AAACG9876H1Z2")
                    .primaryRole("ROLE_INVESTOR")
                    .isVerified(true)
                    .isActive(true)
                    .roles(new HashSet<>(Collections.singletonList(investorRole)))
                    .build();
            final User savedInvestor = userRepository.save(investor);

            InvestorProfile investorProfile = InvestorProfile.builder()
                    .user(savedInvestor)
                    .firmName("Sterling India Ventures")
                    .firmWebsite("https://sterlingindia.demo")
                    .state("Maharashtra")
                    .city("Mumbai")
                    .pincode("400051")
                    .gstin("27AAACG9876H1Z2")
                    .investmentRangeMin(new BigDecimal("2500000.00"))   // ₹25 Lakhs
                    .investmentRangeMax(new BigDecimal("50000000.00"))  // ₹5 Crores
                    .aum(new BigDecimal("450000000.00"))               // ₹45 Crores
                    .preferredStages("Pre-Seed, Seed, Series A")
                    .targetIndustries("AI & DeepTech, FinTech, B2B SaaS")
                    .bio("Leading venture syndicate backing exceptional Indian founders across Bengaluru, Mumbai, and Delhi NCR.")
                    .build();
            investorProfileRepository.save(investorProfile);

            // Bookmark NexaAI
            startupRepository.findBySlug("nexa-ai-technologies").ifPresent(s -> {
                SavedStartup saved = SavedStartup.builder().user(savedInvestor).startup(s).build();
                savedStartupRepository.save(saved);

                // Schedule sample meeting in IST
                Appointment appointment = Appointment.builder()
                        .hostUser(s.getFounder())
                        .attendeeUser(savedInvestor)
                        .startup(s)
                        .title("Investor Pitch & Technical Due Diligence")
                        .appointmentType(AppointmentType.INVESTOR_PITCH)
                        .startTime(LocalDateTime.now().plusDays(3).withHour(14).withMinute(0))
                        .endTime(LocalDateTime.now().plusDays(3).withHour(14).withMinute(45))
                        .status(AppointmentStatus.ACCEPTED)
                        .meetingLink("https://meet.venturebridge.com/room-dealflow-772")
                        .notes("Discussion on NexaAI ARR trajectory, Indian banking customer acquisition, and Series A term sheet.")
                        .build();
                appointmentRepository.save(appointment);
            });
            log.info("Investor demo account seeded: investor@venturebridge.com");
            }
        }

        // 5. Customer User
        if (!userRepository.existsByEmail("customer@venturebridge.com")) {
            if (demoSeedPassword == null || demoSeedPassword.isBlank()) {
                log.info("Skipping demo Customer seed (DEMO_SEED_PASSWORD not configured).");
            } else {
            User customer = User.builder()
                    .email("customer@venturebridge.com")
                    .password(passwordEncoder.encode(demoSeedPassword))
                    .firstName("David")
                    .lastName("Vance")
                    .phone("+91 99000 88888")
                    .state("Haryana")
                    .city("Gurugram")
                    .pincode("122002")
                    .businessAddress("Cyber City, Phase 2, Gurugram, Haryana 122002")
                    .gstin("06AAACD5555K1Z8")
                    .primaryRole("ROLE_CUSTOMER")
                    .isVerified(true)
                    .isActive(true)
                    .roles(new HashSet<>(Collections.singletonList(customerRole)))
                    .build();
            final User savedCustomer = userRepository.save(customer);

            CustomerProfile customerProfile = CustomerProfile.builder()
                    .user(savedCustomer)
                    .companyName("Tata Enterprise Solutions")
                    .jobTitle("Head of Procurement & Vendor Innovation")
                    .companySize("10,000+")
                    .industry("Enterprise Consulting & BFSI")
                    .state("Haryana")
                    .city("Gurugram")
                    .pincode("122002")
                    .gstin("06AAACD5555K1Z8")
                    .procurementInterests("AI Contract Intelligence, Multi-Cloud Identity, DPDP Act Compliance")
                    .bio("Managing procurement and technology evaluation for Indian corporate enterprises.")
                    .build();
            customerProfileRepository.save(customerProfile);

            // Submit customer enquiry
            startupRepository.findBySlug("nexa-ai-technologies").ifPresent(s -> {
                Enquiry enquiry = Enquiry.builder()
                        .sender(savedCustomer)
                        .startup(s)
                        .message("We would like to request an interactive demonstration of NexaContract Copilot for our procurement compliance team of 45 professionals.")
                        .contactEmail("david.vance@tata.demo")
                        .phone("+91 99000 88888")
                        .status("NEW")
                        .build();
                enquiryRepository.save(enquiry);
            });
            log.info("Customer demo account seeded: customer@venturebridge.com");
            }
        }

        // 6. Ensure Founder has active Growth subscription
        userRepository.findByEmail("founder@venturebridge.com").ifPresent(founder -> {
            boolean hasActive = subscriptionRepository.findTopByUserIdAndStatusOrderByCreatedAtDesc(founder.getId(), "ACTIVE").isPresent();
            if (!hasActive) {
                planRepository.findByCode("GROWTH").ifPresent(plan -> {
                    Subscription sub = Subscription.builder()
                            .user(founder)
                            .plan(plan)
                            .billingCycle("ANNUAL")
                            .startDate(LocalDateTime.now().minusDays(15))
                            .endDate(LocalDateTime.now().plusMonths(11).plusDays(15))
                            .status("ACTIVE")
                            .autoRenew(true)
                            .build();
                    subscriptionRepository.save(sub);
                    log.info("Active Growth Plan linked to founder@venturebridge.com");
                });
            }
        });

        // 7. Ensure PostgreSQL Performance Indexes exist
        try {
            if (jdbcTemplate != null) {
                jdbcTemplate.execute("CREATE INDEX IF NOT EXISTS idx_sub_user_status ON subscriptions (user_id, status)");
                jdbcTemplate.execute("CREATE INDEX IF NOT EXISTS idx_pt_user_status ON payment_transactions (user_id, status)");
                jdbcTemplate.execute("CREATE INDEX IF NOT EXISTS idx_apt_host_user ON appointments (host_user_id)");
                jdbcTemplate.execute("CREATE INDEX IF NOT EXISTS idx_apt_attendee_user ON appointments (attendee_user_id)");
                jdbcTemplate.execute("CREATE INDEX IF NOT EXISTS idx_startup_founder ON startups (founder_id)");
                jdbcTemplate.execute("CREATE INDEX IF NOT EXISTS idx_prod_startup ON products (startup_id)");
                jdbcTemplate.execute("CREATE INDEX IF NOT EXISTS idx_enq_startup ON enquiries (startup_id)");
                jdbcTemplate.execute("CREATE INDEX IF NOT EXISTS idx_enq_sender ON enquiries (sender_id)");
                jdbcTemplate.execute("CREATE INDEX IF NOT EXISTS idx_saved_startup_user ON saved_startups (user_id)");
                jdbcTemplate.execute("CREATE INDEX IF NOT EXISTS idx_saved_prod_user ON saved_products (user_id)");
            }
        } catch (Exception e) {
            log.warn("Index check notice: {}", e.getMessage());
        }

        log.info("Database seeding complete. All four India-first role profiles and initial demo ecosystem ready.");
    }
}
