package com.venturebridge.modules.admin;

import com.venturebridge.common.PagedResponse;
import com.venturebridge.common.ResourceNotFoundException;
import com.venturebridge.modules.appointment.AppointmentRepository;
import com.venturebridge.modules.customer.EnquiryRepository;
import com.venturebridge.modules.payment.PaymentTransaction;
import com.venturebridge.modules.payment.PaymentTransactionRepository;
import com.venturebridge.modules.pitch.PitchRequestRepository;
import com.venturebridge.modules.product.ProductRepository;
import com.venturebridge.modules.startup.Startup;
import com.venturebridge.modules.startup.StartupDto;
import com.venturebridge.modules.startup.StartupRepository;
import com.venturebridge.modules.startup.StartupService;
import com.venturebridge.modules.notification.NotificationService;
import com.venturebridge.modules.subscription.Subscription;
import com.venturebridge.modules.subscription.SubscriptionPlan;
import com.venturebridge.modules.subscription.SubscriptionPlanRepository;
import com.venturebridge.modules.subscription.SubscriptionRepository;
import com.venturebridge.modules.support.SupportDto;
import com.venturebridge.modules.user.User;
import com.venturebridge.modules.user.UserRepository;
import com.venturebridge.modules.verification.VerificationRequestRepository;
import com.venturebridge.security.UserDetailsServiceImpl;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

@Service
@RequiredArgsConstructor
public class AdminService {

    private final UserRepository userRepository;
    private final StartupRepository startupRepository;
    private final ProductRepository productRepository;
    private final AppointmentRepository appointmentRepository;
    private final PaymentTransactionRepository paymentRepository;
    private final VerificationRequestRepository verificationRepository;
    private final ReportRepository reportRepository;
    private final SubscriptionRepository subscriptionRepository;
    private final SubscriptionPlanRepository planRepository;
    private final PitchRequestRepository pitchRequestRepository;
    private final EnquiryRepository enquiryRepository;
    private final StartupService startupService;
    private final NotificationService notificationService;
    private final UserDetailsServiceImpl userDetailsService;

    @Transactional(readOnly = true)
    public AdminDto.PlatformStats getPlatformStats() {
        long totalUsers = userRepository.count();
        long totalFounders = userRepository.countByPrimaryRole("ROLE_FOUNDER");
        long totalInvestors = userRepository.countByPrimaryRole("ROLE_INVESTOR");
        long totalCustomers = userRepository.countByPrimaryRole("ROLE_CUSTOMER");

        long totalStartups = startupRepository.count();
        long verifiedStartups = startupRepository.countByIsVerifiedTrue();
        long featuredStartups = startupRepository.countByIsFeaturedTrue();
        long totalProducts = productRepository.count();

        long totalAppointments = appointmentRepository.count();
        long pendingStartups = startupRepository.countByVerificationStatus("PENDING")
                + startupRepository.countByVerificationStatus("UNDER_REVIEW");
        long pendingVerifications = Math.max(pendingStartups, verificationRepository.countByStatus("PENDING"));
        long openReports = reportRepository.countByStatus("OPEN");
        long activeSubscriptions = subscriptionRepository.count();
        long totalPitchRequests = pitchRequestRepository.count();
        long totalEnquiries = enquiryRepository.count();
        BigDecimal totalRevenue = paymentRepository.sumTotalSuccessfulPayments();

        return AdminDto.PlatformStats.builder()
                .totalUsers(totalUsers)
                .totalFounders(totalFounders)
                .totalInvestors(totalInvestors)
                .totalCustomers(totalCustomers)
                .totalStartups(totalStartups)
                .verifiedStartups(verifiedStartups)
                .featuredStartups(featuredStartups)
                .totalProducts(totalProducts)
                .totalAppointments(totalAppointments)
                .pendingVerifications(pendingVerifications)
                .openReports(openReports)
                .activeSubscriptions(activeSubscriptions)
                .totalPitchRequests(totalPitchRequests)
                .totalEnquiries(totalEnquiries)
                .totalRevenue(totalRevenue != null ? totalRevenue : BigDecimal.ZERO)
                .build();
    }

    @Transactional(readOnly = true)
    public List<PaymentTransaction> getRecentPayments(int size) {
        return paymentRepository.findAllByOrderByIdDesc(PageRequest.of(0, size)).getContent();
    }

    @Transactional(readOnly = true)
    public List<SubscriptionPlan> getAllPlans() {
        return planRepository.findAll();
    }

    @Transactional
    public SubscriptionPlan updatePlanPricing(Long planId, BigDecimal priceMonthly, BigDecimal priceAnnual) {
        SubscriptionPlan plan = planRepository.findById(planId)
                .orElseThrow(() -> new ResourceNotFoundException("SubscriptionPlan", "id", planId));
        if (priceMonthly != null) plan.setPriceMonthly(priceMonthly);
        if (priceAnnual != null) plan.setPriceAnnual(priceAnnual);
        return planRepository.save(plan);
    }

    @Transactional(readOnly = true)
    public List<Subscription> getAllSubscriptions() {
        return subscriptionRepository.findAll();
    }

    @Transactional
    public Report createReport(Long reporterId, SupportDto.CreateReportRequest request) {
        User reporter = userRepository.findById(reporterId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", reporterId));
        Startup reportedStartup = request.getReportedStartupId() != null
                ? startupRepository.findById(request.getReportedStartupId()).orElse(null)
                : null;
        User reportedUser = request.getReportedUserId() != null
                ? userRepository.findById(request.getReportedUserId()).orElse(null)
                : null;

        String refId = "VB-CMP-" + java.time.Year.now().getValue() + "-" +
                java.util.concurrent.ThreadLocalRandom.current().nextInt(1000, 9999);

        Report report = Report.builder()
                .referenceId(refId)
                .reporter(reporter)
                .reportedStartup(reportedStartup)
                .reportedUser(reportedUser)
                .category(request.getCategory().trim().toUpperCase())
                .reason(request.getReason().trim())
                .details(request.getDetails().trim())
                .status("OPEN")
                .build();
        report = reportRepository.save(report);

        notificationService.notifyAdmins(
                "New Complaint Filed: " + refId,
                reporter.getFullName() + " reported: " + report.getReason(),
                "COMPLAINT",
                "/admin/reports?tab=REPORTS"
        );
        return report;
    }

    @Transactional(readOnly = true)
    public List<Report> getReportsByUser(Long reporterId) {
        return reportRepository.findByReporterIdOrderByCreatedAtDesc(reporterId);
    }

    @Transactional(readOnly = true)
    public List<Report> getAllReports() {
        return reportRepository.findAllByOrderByCreatedAtDesc();
    }

    @Transactional
    public Report updateReportStatus(Long id, String status) {
        return updateReportStatus(id, status, null, null);
    }

    @Transactional
    public Report updateReportStatus(Long id, String status, String adminResponse, String adminNotes) {
        Report report = reportRepository.findWithDetailsById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Report", "id", id));
        String upperStatus = status != null ? status.trim().toUpperCase() : "OPEN";
        report.setStatus(upperStatus);
        if (adminResponse != null) {
            report.setAdminResponse(adminResponse.trim().isEmpty() ? null : adminResponse.trim());
        }
        if (adminNotes != null) {
            report.setAdminNotes(adminNotes.trim().isEmpty() ? null : adminNotes.trim());
        }
        report = reportRepository.save(report);

        if (report.getReporter() != null) {
            String roleRoute = switch (report.getReporterRole()) {
                case "FOUNDER" -> "/founder/support";
                case "INVESTOR" -> "/investor/support";
                case "CUSTOMER" -> "/customer/support";
                default -> "/admin/reports";
            };
            notificationService.createNotification(
                    report.getReporter().getId(),
                    "Complaint Update: " + (report.getReferenceId() != null ? report.getReferenceId() : "#" + report.getId()),
                    "Status updated to " + upperStatus + (report.getAdminResponse() != null ? " — " + report.getAdminResponse() : ""),
                    "COMPLAINT",
                    roleRoute
            );
        }
        return report;
    }

    @Transactional(readOnly = true)
    public PagedResponse<User> getUsers(String role, String search, int page, int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());
        Page<User> usersPage;

        if (role != null && !role.isBlank() && !role.equalsIgnoreCase("All")) {
            usersPage = userRepository.findByPrimaryRole(role.toUpperCase().startsWith("ROLE_") ? role.toUpperCase() : "ROLE_" + role.toUpperCase(), pageable);
        } else if (search != null && !search.isBlank()) {
            usersPage = userRepository.findByFirstNameContainingIgnoreCaseOrLastNameContainingIgnoreCaseOrEmailContainingIgnoreCase(search, search, search, pageable);
        } else {
            usersPage = userRepository.findAll(pageable);
        }

        return PagedResponse.from(usersPage);
    }

    @Transactional
    public User updateUserStatus(Long userId, AdminDto.UserStatusUpdate update) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", userId));

        if (update.getIsActive() != null) user.setIsActive(update.getIsActive());
        if (update.getIsVerified() != null) user.setIsVerified(update.getIsVerified());

        User saved = userRepository.save(user);
        userDetailsService.evictUser(saved.getEmail());
        return saved;
    }

    @Transactional
    public StartupDto.Response moderateStartup(Long startupId, AdminDto.StartupModerationUpdate update) {
        Startup startup = startupRepository.findById(startupId)
                .orElseThrow(() -> new ResourceNotFoundException("Startup", "id", startupId));

        if (update.getIsVerified() != null) startup.setIsVerified(update.getIsVerified());
        if (update.getIsFeatured() != null) startup.setIsFeatured(update.getIsFeatured());
        if (update.getIsPublished() != null) startup.setIsPublished(update.getIsPublished());

        startup = startupRepository.save(startup);
        return startupService.mapToDto(startup);
    }
}
