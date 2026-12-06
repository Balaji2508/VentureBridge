package com.venturebridge.modules.admin;

import com.venturebridge.common.BadRequestException;
import com.venturebridge.common.PagedResponse;
import com.venturebridge.common.ResourceNotFoundException;
import com.venturebridge.modules.appointment.AppointmentRepository;
import com.venturebridge.modules.customer.EnquiryRepository;
import com.venturebridge.modules.payment.PaymentAuditLog;
import com.venturebridge.modules.payment.PaymentAuditLogRepository;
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
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class AdminService {

    private final UserRepository userRepository;
    private final StartupRepository startupRepository;
    private final ProductRepository productRepository;
    private final AppointmentRepository appointmentRepository;
    private final PaymentTransactionRepository paymentRepository;
    private final PaymentAuditLogRepository paymentAuditLogRepository;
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
    public List<PaymentTransaction> getRecentPayments(int size, String statusFilter, String search) {
        String statusNorm = (statusFilter != null && !statusFilter.isBlank() && !"ALL".equalsIgnoreCase(statusFilter))
                ? statusFilter.trim().toUpperCase()
                : null;
        String q = (search != null && !search.isBlank()) ? search.trim().toLowerCase() : null;

        List<PaymentTransaction> all = paymentRepository.findAllWithDetailsOrderByIdDesc();
        return all.stream()
                .filter(tx -> {
                    if (statusNorm != null) {
                        String txStatus = tx.getStatus() != null ? tx.getStatus().toUpperCase() : "";
                        if ("PAID".equals(statusNorm)) {
                            if (!"PAID".equals(txStatus) && !"SUCCESS".equals(txStatus)) return false;
                        } else if (!statusNorm.equals(txStatus)) {
                            return false;
                        }
                    }
                    if (q != null) {
                        boolean match = (tx.getTransactionReference() != null && tx.getTransactionReference().toLowerCase().contains(q))
                                || (tx.getInvoiceNumber() != null && tx.getInvoiceNumber().toLowerCase().contains(q))
                                || (tx.getRazorpayOrderId() != null && tx.getRazorpayOrderId().toLowerCase().contains(q))
                                || (tx.getUserName() != null && tx.getUserName().toLowerCase().contains(q))
                                || (tx.getUserEmail() != null && tx.getUserEmail().toLowerCase().contains(q))
                                || (tx.getStartupName() != null && tx.getStartupName().toLowerCase().contains(q));
                        if (!match) return false;
                    }
                    return true;
                })
                .limit(Math.max(1, size))
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<PaymentTransaction> getPendingPaymentRequests() {
        return paymentRepository.findByStatusWithDetailsOrderByIdDesc("PENDING");
    }

    @Transactional(readOnly = true)
    public List<PaymentAuditLog> getPaymentAuditLogs() {
        return paymentAuditLogRepository.findTop100ByOrderByCreatedAtDesc();
    }

    @Transactional
    public PaymentTransaction confirmManualPayment(Long adminId, Long txId, AdminDto.ManualPaymentConfirmRequest req) {
        PaymentTransaction tx = paymentRepository.findById(txId)
                .orElseThrow(() -> new ResourceNotFoundException("PaymentTransaction", "id", txId));
        User admin = userRepository.findById(adminId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", adminId));

        if (tx.getUser() != null && tx.getUser().getId().equals(adminId)) {
            throw new AccessDeniedException("Administrators cannot confirm their own subscription payments.");
        }

        String currentStatus = tx.getStatus() != null ? tx.getStatus().toUpperCase() : "";
        if ("PAID".equals(currentStatus) || "SUCCESS".equals(currentStatus)) {
            throw new BadRequestException("This payment has already been confirmed and cannot be confirmed again.");
        }
        if ("REFUNDED".equals(currentStatus)) {
            throw new BadRequestException("Refunded payments cannot be confirmed.");
        }

        if (req.getPaymentReference() == null || req.getPaymentReference().trim().isEmpty()) {
            throw new BadRequestException("Payment reference / UTR / transaction number is required.");
        }

        LocalDateTime now = LocalDateTime.now();
        String method = (req.getPaymentMethod() != null && !req.getPaymentMethod().isBlank())
                ? req.getPaymentMethod().trim().toUpperCase()
                : "BANK_TRANSFER";
        String extRef = req.getPaymentReference().trim();
        String notes = (req.getNotes() != null && !req.getNotes().isBlank()) ? req.getNotes().trim() : null;

        tx.setStatus("PAID");
        tx.setPaymentMethod(method);
        tx.setPaymentReferenceExternal(extRef);
        tx.setPaymentNotes(notes);
        tx.setVerifiedByUserId(adminId);
        tx.setVerifiedByName(admin.getFullName());
        tx.setVerifiedAt(now);
        if (tx.getInvoiceNumber() == null || tx.getInvoiceNumber().isBlank()) {
            tx.setInvoiceNumber("VB-INV-" + now.getYear() + "-" + String.format("%05d", tx.getId()));
            tx.setInvoiceUrl("/api/v1/payments/receipt/" + tx.getId());
        }

        Subscription linkedSub = tx.getSubscription();
        if (linkedSub != null) {
            // Cancel prior ACTIVE subscriptions on the same scope before activating
            Long ownerId = linkedSub.getUser().getId();
            Long startupId = linkedSub.getStartup() != null ? linkedSub.getStartup().getId() : null;
            List<Subscription> existingSubs = startupId != null
                    ? subscriptionRepository.findByUserIdAndStartupIdOrderByIdDesc(ownerId, startupId)
                    : subscriptionRepository.findByUserIdOrderByIdDesc(ownerId);
            for (Subscription prev : existingSubs) {
                if (!prev.getId().equals(linkedSub.getId()) && "ACTIVE".equalsIgnoreCase(prev.getStatus())) {
                    if (startupId != null || prev.getStartup() == null) {
                        prev.setStatus("CANCELLED");
                        subscriptionRepository.save(prev);
                    }
                }
            }

            int months = "ANNUAL".equalsIgnoreCase(linkedSub.getBillingCycle()) ? 12 : 1;
            linkedSub.setStatus("ACTIVE");
            linkedSub.setStartDate(now);
            linkedSub.setEndDate(now.plusMonths(months));
            linkedSub = subscriptionRepository.save(linkedSub);
        }

        tx = paymentRepository.save(tx);

        paymentAuditLogRepository.save(PaymentAuditLog.builder()
                .paymentTransaction(tx)
                .subscription(linkedSub)
                .action("PAYMENT_CONFIRMED_AND_ACTIVATED")
                .actorUser(admin)
                .actorName(admin.getFullName())
                .details("Payment verified as PAID via " + method + " (Ref: " + extRef + "). "
                        + (linkedSub != null ? "Subscription #" + linkedSub.getId() + " set to ACTIVE." : "")
                        + (notes != null ? " Notes: " + notes : ""))
                .createdAt(now)
                .build());

        if (tx.getUser() != null) {
            try {
                notificationService.createNotification(
                        tx.getUser(),
                        "Subscription Activated: " + tx.getPlanName(),
                        "Admin verified payment (Ref: " + extRef + "). Your " + tx.getPlanName() + " membership is now ACTIVE.",
                        "PAYMENT_VERIFIED",
                        "/founder/subscription"
                );
            } catch (Exception ignored) {
            }
        }

        return tx;
    }

    @Transactional
    public PaymentTransaction updatePaymentStatus(Long adminId, Long txId, AdminDto.PaymentStatusUpdateRequest req) {
        PaymentTransaction tx = paymentRepository.findById(txId)
                .orElseThrow(() -> new ResourceNotFoundException("PaymentTransaction", "id", txId));
        User admin = userRepository.findById(adminId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", adminId));

        String nextStatus = req.getStatus() != null ? req.getStatus().trim().toUpperCase() : "";
        if (!"FAILED".equals(nextStatus) && !"REFUNDED".equals(nextStatus)) {
            throw new BadRequestException("Payment status update only supports FAILED or REFUNDED.");
        }

        if ("REFUNDED".equals(nextStatus) && !"PAID".equalsIgnoreCase(tx.getStatus()) && !"SUCCESS".equalsIgnoreCase(tx.getStatus())) {
            throw new BadRequestException("Only verified PAID transactions can be marked REFUNDED.");
        }
        if ("FAILED".equals(nextStatus) && ("PAID".equalsIgnoreCase(tx.getStatus()) || "SUCCESS".equalsIgnoreCase(tx.getStatus()))) {
            throw new BadRequestException("Verified PAID transactions cannot be marked FAILED.");
        }

        LocalDateTime now = LocalDateTime.now();
        tx.setStatus(nextStatus);
        if (req.getNotes() != null && !req.getNotes().isBlank()) {
            tx.setPaymentNotes(req.getNotes().trim());
        }
        tx.setVerifiedByUserId(adminId);
        tx.setVerifiedByName(admin.getFullName());
        tx.setVerifiedAt(now);
        tx = paymentRepository.save(tx);

        if (tx.getSubscription() != null && ("FAILED".equals(nextStatus) || "REFUNDED".equals(nextStatus))) {
            Subscription sub = tx.getSubscription();
            if ("PENDING_PAYMENT".equalsIgnoreCase(sub.getStatus()) || "ACTIVE".equalsIgnoreCase(sub.getStatus())) {
                sub.setStatus("CANCELLED");
                subscriptionRepository.save(sub);
            }
        }

        paymentAuditLogRepository.save(PaymentAuditLog.builder()
                .paymentTransaction(tx)
                .subscription(tx.getSubscription())
                .action("PAYMENT_MARKED_" + nextStatus)
                .actorUser(admin)
                .actorName(admin.getFullName())
                .details("Payment marked " + nextStatus + (req.getNotes() != null ? ": " + req.getNotes().trim() : ""))
                .createdAt(now)
                .build());

        return tx;
    }

    @Transactional
    public Subscription updateSubscriptionStatus(Long adminId, Long subId, AdminDto.SubscriptionStatusUpdateRequest req) {
        Subscription sub = subscriptionRepository.findById(subId)
                .orElseThrow(() -> new ResourceNotFoundException("Subscription", "id", subId));
        User admin = userRepository.findById(adminId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", adminId));

        String action = req.getStatus() != null ? req.getStatus().trim().toUpperCase() : "";
        if ("ACTIVE".equals(action)) {
            if ("PENDING_PAYMENT".equalsIgnoreCase(sub.getStatus())) {
                throw new BadRequestException("Cannot activate a PENDING_PAYMENT subscription before confirming its payment in Pending Requests.");
            }
            sub.setStatus("ACTIVE");
            if (sub.getEndDate() == null || sub.getEndDate().isBefore(LocalDateTime.now())) {
                int months = "ANNUAL".equalsIgnoreCase(sub.getBillingCycle()) ? 12 : 1;
                sub.setStartDate(LocalDateTime.now());
                sub.setEndDate(LocalDateTime.now().plusMonths(months));
            }
        } else if ("RENEW".equals(action)) {
            if ("PENDING_PAYMENT".equalsIgnoreCase(sub.getStatus())) {
                throw new BadRequestException("Cannot renew a subscription awaiting initial payment confirmation.");
            }
            int months = "ANNUAL".equalsIgnoreCase(sub.getBillingCycle()) ? 12 : 1;
            LocalDateTime base = (sub.getEndDate() != null && sub.getEndDate().isAfter(LocalDateTime.now()))
                    ? sub.getEndDate()
                    : LocalDateTime.now();
            sub.setStatus("ACTIVE");
            sub.setEndDate(base.plusMonths(months));
        } else if ("CANCELLED".equals(action) || "EXPIRED".equals(action)) {
            sub.setStatus(action);
        } else {
            throw new BadRequestException("Unsupported subscription status action: " + action);
        }

        sub = subscriptionRepository.save(sub);

        PaymentTransaction linkedTx = paymentRepository.findTopBySubscriptionIdOrderByIdDesc(sub.getId()).orElse(null);
        if (linkedTx != null) {
            paymentAuditLogRepository.save(PaymentAuditLog.builder()
                    .paymentTransaction(linkedTx)
                    .subscription(sub)
                    .action("SUBSCRIPTION_" + action)
                    .actorUser(admin)
                    .actorName(admin.getFullName())
                    .details("Admin updated subscription #" + sub.getId() + " with action " + action)
                    .createdAt(LocalDateTime.now())
                    .build());
        }
        return sub;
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
        return subscriptionRepository.findAllWithDetailsOrderByIdDesc();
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
    public PagedResponse<User> getUsers(String role, String status, String search, int page, int size) {
        String roleFilter = (role != null && !role.isBlank() && !"ALL".equalsIgnoreCase(role))
                ? (role.toUpperCase().startsWith("ROLE_") ? role.toUpperCase() : "ROLE_" + role.toUpperCase())
                : null;
        String statusFilter = (status != null && !status.isBlank() && !"ALL".equalsIgnoreCase(status))
                ? status.trim().toUpperCase()
                : null;
        String searchLower = (search != null && !search.isBlank()) ? search.trim().toLowerCase() : null;

        List<User> allSorted = userRepository.findAll(Sort.by("createdAt").descending());
        List<User> filtered = allSorted.stream()
                .filter(u -> {
                    if (roleFilter != null && !roleFilter.equalsIgnoreCase(u.getPrimaryRole())) {
                        return false;
                    }
                    if ("ACTIVE".equals(statusFilter) && !Boolean.TRUE.equals(u.getIsActive())) {
                        return false;
                    }
                    if ("INACTIVE".equals(statusFilter) && Boolean.TRUE.equals(u.getIsActive())) {
                        return false;
                    }
                    if (searchLower != null) {
                        String fullName = (u.getFullName() != null ? u.getFullName() : "").toLowerCase();
                        String email = (u.getEmail() != null ? u.getEmail() : "").toLowerCase();
                        String phone = (u.getPhone() != null ? u.getPhone() : "").toLowerCase();
                        if (!fullName.contains(searchLower) && !email.contains(searchLower) && !phone.contains(searchLower)) {
                            return false;
                        }
                    }
                    return true;
                })
                .collect(Collectors.toList());

        int safeSize = Math.max(1, size);
        int safePage = Math.max(0, page);
        int start = Math.min(safePage * safeSize, filtered.size());
        int end = Math.min(start + safeSize, filtered.size());
        Pageable pageable = PageRequest.of(safePage, safeSize, Sort.by("createdAt").descending());
        Page<User> usersPage = new PageImpl<>(filtered.subList(start, end), pageable, filtered.size());
        return PagedResponse.from(usersPage);
    }

    @Transactional(readOnly = true)
    public AdminDto.UserDetailResponse getUserDetails(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", userId));
        List<StartupDto.Response> startups = startupRepository.findByFounderIdAndStatusNot(userId, "DELETED")
                .stream()
                .map(startupService::mapToDto)
                .collect(Collectors.toList());
        return AdminDto.UserDetailResponse.builder()
                .user(user)
                .startups(startups)
                .build();
    }

    @Transactional
    public User updateUserDetails(Long userId, AdminDto.UserUpdateRequest req) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", userId));

        if (req.getFirstName() != null && !req.getFirstName().isBlank()) user.setFirstName(req.getFirstName().trim());
        if (req.getLastName() != null && !req.getLastName().isBlank()) user.setLastName(req.getLastName().trim());
        if (req.getPhone() != null) user.setPhone(req.getPhone().trim());
        if (req.getState() != null) user.setState(req.getState().trim());
        if (req.getCity() != null) user.setCity(req.getCity().trim());
        if (req.getPincode() != null) user.setPincode(req.getPincode().trim());
        if (req.getBusinessAddress() != null) user.setBusinessAddress(req.getBusinessAddress().trim());
        if (req.getGstin() != null) user.setGstin(req.getGstin().trim().toUpperCase());
        if (req.getIsActive() != null) user.setIsActive(req.getIsActive());
        if (req.getIsVerified() != null) user.setIsVerified(req.getIsVerified());

        User saved = userRepository.save(user);
        userDetailsService.evictUser(saved.getEmail());
        return saved;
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
