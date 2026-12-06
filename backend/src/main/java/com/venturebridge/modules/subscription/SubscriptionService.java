package com.venturebridge.modules.subscription;

import com.venturebridge.common.BadRequestException;
import com.venturebridge.common.ResourceNotFoundException;
import com.venturebridge.modules.notification.NotificationService;
import com.venturebridge.modules.payment.PaymentAuditLog;
import com.venturebridge.modules.payment.PaymentAuditLogRepository;
import com.venturebridge.modules.payment.PaymentTransaction;
import com.venturebridge.modules.payment.PaymentTransactionRepository;
import com.venturebridge.modules.startup.Startup;
import com.venturebridge.modules.startup.StartupRepository;
import com.venturebridge.modules.user.User;
import com.venturebridge.modules.user.UserRepository;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.time.Year;
import java.util.List;
import java.util.concurrent.ThreadLocalRandom;

@Service
@RequiredArgsConstructor
public class SubscriptionService {

    private final SubscriptionPlanRepository planRepository;
    private final SubscriptionRepository subscriptionRepository;
    private final PaymentTransactionRepository paymentTransactionRepository;
    private final PaymentAuditLogRepository paymentAuditLogRepository;
    private final UserRepository userRepository;
    private final StartupRepository startupRepository;
    private final NotificationService notificationService;

    @Value("${app.tax.gst-rate:0.18}")
    private BigDecimal gstRate;

    @Transactional(readOnly = true)
    public List<SubscriptionPlan> getAllActivePlans() {
        return planRepository.findByIsActiveTrue();
    }

    @Transactional(readOnly = true)
    public List<Subscription> getFounderSubscriptions(Long userId) {
        return subscriptionRepository.findByUserIdOrderByIdDesc(userId);
    }

    @Transactional
    public Subscription getCurrentSubscription(Long userId) {
        return getCurrentSubscription(userId, null);
    }

    @Transactional
    public Subscription getCurrentSubscription(Long userId, Long startupId) {
        Subscription sub = (startupId != null
                ? subscriptionRepository.findTopByUserIdAndStartupIdAndStatusOrderByIdDesc(userId, startupId, "ACTIVE")
                : subscriptionRepository.findTopByUserIdAndStatusOrderByCreatedAtDesc(userId, "ACTIVE"))
                .orElse(null);
        if (sub != null && sub.getEndDate() != null && sub.getEndDate().isBefore(LocalDateTime.now())) {
            sub.setStatus("EXPIRED");
            sub = subscriptionRepository.save(sub);
        }
        return sub != null && "ACTIVE".equalsIgnoreCase(sub.getStatus()) ? sub : null;
    }

    @Transactional
    public SubscriptionOverview getSubscriptionOverview(Long userId) {
        return getSubscriptionOverview(userId, null);
    }

    @Transactional
    public SubscriptionOverview getSubscriptionOverview(Long userId, Long startupId) {
        if (startupId != null) {
            Startup startup = startupRepository.findById(startupId)
                    .orElseThrow(() -> new ResourceNotFoundException("Startup", "id", startupId));
            if (!startup.getFounder().getId().equals(userId)) {
                throw new BadRequestException("You do not have permission to view subscriptions for this startup.");
            }
        }

        List<Subscription> allSubs = startupId != null
                ? subscriptionRepository.findByUserIdAndStartupIdOrderByIdDesc(userId, startupId)
                : subscriptionRepository.findByUserIdOrderByIdDesc(userId);
        Subscription latestRelevant = null;

        for (Subscription s : allSubs) {
            if ("ACTIVE".equalsIgnoreCase(s.getStatus())) {
                if (s.getEndDate() != null && s.getEndDate().isBefore(LocalDateTime.now())) {
                    s.setStatus("EXPIRED");
                    subscriptionRepository.save(s);
                } else {
                    latestRelevant = s;
                    break;
                }
            }
        }

        Subscription latestPending = allSubs.stream()
                .filter(s -> "PENDING_PAYMENT".equalsIgnoreCase(s.getStatus()))
                .findFirst()
                .orElse(null);

        if (latestRelevant == null) {
            latestRelevant = allSubs.stream()
                    .filter(s -> "PENDING_PAYMENT".equalsIgnoreCase(s.getStatus())
                            || "EXPIRED".equalsIgnoreCase(s.getStatus())
                            || "CANCELLED".equalsIgnoreCase(s.getStatus()))
                    .findFirst()
                    .orElse(null);
        }

        String effectiveStatus = "NONE";
        boolean hasActive = false;
        if (latestRelevant != null) {
            effectiveStatus = latestRelevant.getStatus() != null ? latestRelevant.getStatus().toUpperCase() : "NONE";
            hasActive = "ACTIVE".equals(effectiveStatus);
        }

        boolean hasPending = latestPending != null;
        BigDecimal pendingAmount = null;
        String pendingTxRef = null;
        if (latestPending != null) {
            PaymentTransaction pendingTx = paymentTransactionRepository
                    .findTopBySubscriptionIdOrderByIdDesc(latestPending.getId())
                    .orElse(null);
            if (pendingTx != null) {
                pendingAmount = pendingTx.getAmount();
                pendingTxRef = pendingTx.getTransactionReference();
            }
        }

        return SubscriptionOverview.builder()
                .subscription(latestRelevant)
                .effectiveStatus(effectiveStatus)
                .hasActiveSubscription(hasActive)
                .hasPendingPayment(hasPending)
                .pendingSubscriptionId(latestPending != null ? latestPending.getId() : null)
                .pendingPlanName(latestPending != null && latestPending.getPlan() != null ? latestPending.getPlan().getName() : null)
                .pendingPlanCode(latestPending != null && latestPending.getPlan() != null ? latestPending.getPlan().getCode() : null)
                .pendingOrderId(latestPending != null ? latestPending.getRequestReference() : null)
                .pendingTransactionReference(pendingTxRef)
                .pendingAmountInr(pendingAmount)
                .build();
    }

    @Transactional
    public SubscriptionRequestConfirmation createSubscriptionRequest(Long userId, SubscriptionRequestInput req) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", userId));

        SubscriptionPlan plan = resolvePlan(req.getPlanCode(), req.getPlanId());

        Startup startup = null;
        if (req.getStartupId() != null) {
            startup = startupRepository.findById(req.getStartupId())
                    .orElseThrow(() -> new ResourceNotFoundException("Startup", "id", req.getStartupId()));
            if (!startup.getFounder().getId().equals(userId)) {
                throw new BadRequestException("You do not own the selected startup.");
            }
        } else {
            List<Startup> owned = startupRepository.findByFounderIdAndStatusNot(userId, "DELETED");
            if (!owned.isEmpty()) {
                startup = owned.get(0);
            }
        }

        String billingCycle = "ANNUAL".equalsIgnoreCase(req.getBillingCycle()) ? "ANNUAL" : "MONTHLY";
        boolean isAnnual = "ANNUAL".equals(billingCycle);
        int months = isAnnual ? 12 : 1;
        String durationLabel = isAnnual ? "12 Months (1 Year)" : "1 Month (30 Days)";

        BigDecimal baseAmount = isAnnual ? plan.getPriceAnnual() : plan.getPriceMonthly();
        if (baseAmount == null) {
            baseAmount = BigDecimal.ZERO;
        }
        baseAmount = baseAmount.setScale(2, RoundingMode.HALF_UP);
        BigDecimal effectiveGstRate = gstRate != null ? gstRate : new BigDecimal("0.18");
        BigDecimal gstAmount = baseAmount.multiply(effectiveGstRate).setScale(2, RoundingMode.HALF_UP);
        BigDecimal totalAmount = baseAmount.add(gstAmount).setScale(2, RoundingMode.HALF_UP);

        String requestRef = "VB-REQ-" + Year.now().getValue() + "-" + ThreadLocalRandom.current().nextInt(100000, 999999);
        String txRef = "VB-TXN-" + System.currentTimeMillis() + "-" + ThreadLocalRandom.current().nextInt(100, 999);

        String customerName = trimOrFallback(req.getCustomerName(), user.getFullName());
        String customerEmail = trimOrFallback(req.getCustomerEmail(), user.getEmail());
        String customerPhone = trimOrFallback(req.getCustomerPhone(), user.getPhone());
        String gstin = trimOrFallback(req.getGstin(), user.getGstin());

        LocalDateTime now = LocalDateTime.now();

        // Create PENDING_PAYMENT subscription — never mark as ACTIVE until Admin confirms payment!
        Subscription sub = Subscription.builder()
                .user(user)
                .startup(startup)
                .plan(plan)
                .billingCycle(billingCycle)
                .startDate(now)
                .endDate(now.plusMonths(months))
                .status("PENDING_PAYMENT")
                .autoRenew(true)
                .requestReference(requestRef)
                .customerName(customerName)
                .customerEmail(customerEmail)
                .customerPhone(customerPhone)
                .gstin(gstin)
                .requestedAt(now)
                .build();
        sub = subscriptionRepository.save(sub);

        PaymentTransaction tx = PaymentTransaction.builder()
                .user(user)
                .startup(startup)
                .subscription(sub)
                .transactionReference(txRef)
                .paymentGateway("MANUAL_BILLING")
                .razorpayOrderId(requestRef)
                .baseAmount(baseAmount)
                .taxAmount(gstAmount)
                .amount(totalAmount)
                .currency("INR")
                .status("PENDING")
                .planCode(plan.getCode())
                .billingCycle(billingCycle)
                .gstin(gstin)
                .paymentNotes(req.getNotes())
                .createdAt(now)
                .build();
        tx = paymentTransactionRepository.save(tx);

        paymentAuditLogRepository.save(PaymentAuditLog.builder()
                .paymentTransaction(tx)
                .subscription(sub)
                .action("SUBSCRIPTION_REQUEST_SUBMITTED")
                .actorUser(user)
                .actorName(customerName)
                .details("Subscription upgrade request submitted (" + requestRef + ") for " + plan.getName()
                        + " [" + billingCycle + "], total ₹" + totalAmount + ". Payment status: PENDING.")
                .createdAt(now)
                .build());

        try {
            notificationService.notifyAdmins(
                    "Subscription Request Pending Payment: " + requestRef,
                    customerName + " requested " + plan.getName() + " (" + billingCycle + ") — ₹" + totalAmount + " awaiting payment verification.",
                    "PAYMENT_PENDING",
                    "/admin/billing?tab=requests"
            );
        } catch (Exception ignored) {
        }

        return SubscriptionRequestConfirmation.builder()
                .requestReference(requestRef)
                .transactionReference(txRef)
                .subscriptionId(sub.getId())
                .paymentTransactionId(tx.getId())
                .planName(plan.getName())
                .planCode(plan.getCode())
                .billingCycle(billingCycle)
                .durationLabel(durationLabel)
                .baseAmount(baseAmount)
                .gstPercentage(effectiveGstRate.multiply(new BigDecimal("100")).setScale(0, RoundingMode.HALF_UP).intValue())
                .gstAmount(gstAmount)
                .totalAmount(totalAmount)
                .currency("INR")
                .paymentStatus("PENDING")
                .subscriptionStatus("PENDING_PAYMENT")
                .customerName(customerName)
                .customerEmail(customerEmail)
                .customerPhone(customerPhone)
                .startupId(startup != null ? startup.getId() : null)
                .startupName(startup != null ? startup.getName() : null)
                .gstin(gstin)
                .requestedAt(now)
                .message("Subscription request submitted. Payment confirmation will be handled separately by the VentureBridge billing team before your plan becomes active.")
                .build();
    }

    private SubscriptionPlan resolvePlan(String planCode, Long planId) {
        SubscriptionPlan plan = null;
        if (planCode != null && !planCode.isBlank()) {
            plan = planRepository.findByCode(planCode.trim().toUpperCase()).orElse(null);
        }
        if (plan == null && planId != null) {
            plan = planRepository.findById(planId).orElse(null);
        }
        if (plan == null) {
            throw new ResourceNotFoundException("SubscriptionPlan", "code", planCode != null ? planCode : String.valueOf(planId));
        }
        return plan;
    }

    private String trimOrFallback(String val, String fallback) {
        if (val != null && !val.trim().isEmpty()) {
            return val.trim();
        }
        return fallback;
    }

    @Transactional
    public Subscription upgradeSubscription(Long userId, String planCode, String billingCycle) {
        return upgradeSubscription(userId, planCode, billingCycle, null);
    }

    @Transactional
    public Subscription activateFreeSubscription(Long userId, String planCode, String billingCycle, Long startupId) {
        SubscriptionPlan plan = planRepository.findByCode(planCode)
                .orElseThrow(() -> new ResourceNotFoundException("SubscriptionPlan", "code", planCode));
        boolean isAnnual = "ANNUAL".equalsIgnoreCase(billingCycle);
        BigDecimal price = isAnnual ? plan.getPriceAnnual() : plan.getPriceMonthly();
        if (price != null && price.compareTo(BigDecimal.ZERO) > 0) {
            throw new BadRequestException("This paid plan requires submitting a subscription request and manual payment confirmation before activation.");
        }
        return upgradeSubscription(userId, planCode, billingCycle, startupId);
    }

    @Transactional
    public Subscription upgradeSubscription(Long userId, String planCode, String billingCycle, Long startupId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", userId));

        SubscriptionPlan plan = planRepository.findByCode(planCode)
                .orElseThrow(() -> new ResourceNotFoundException("SubscriptionPlan", "code", planCode));

        Startup startup = null;
        if (startupId != null) {
            startup = startupRepository.findById(startupId)
                    .orElseThrow(() -> new ResourceNotFoundException("Startup", "id", startupId));
            if (!startup.getFounder().getId().equals(userId)) {
                throw new BadRequestException("You do not own this startup.");
            }
            subscriptionRepository.findTopByUserIdAndStartupIdAndStatusOrderByIdDesc(userId, startupId, "ACTIVE")
                    .ifPresent(oldSub -> {
                        oldSub.setStatus("CANCELLED");
                        subscriptionRepository.save(oldSub);
                    });
        } else {
            List<Subscription> existing = subscriptionRepository.findByUserIdOrderByIdDesc(userId);
            for (Subscription oldSub : existing) {
                if ("ACTIVE".equalsIgnoreCase(oldSub.getStatus()) && oldSub.getStartup() == null) {
                    oldSub.setStatus("CANCELLED");
                    subscriptionRepository.save(oldSub);
                }
            }
        }

        int monthsToAdd = "ANNUAL".equalsIgnoreCase(billingCycle) ? 12 : 1;

        Subscription newSub = Subscription.builder()
                .user(user)
                .startup(startup)
                .plan(plan)
                .billingCycle(billingCycle != null ? billingCycle.toUpperCase() : "MONTHLY")
                .startDate(LocalDateTime.now())
                .endDate(LocalDateTime.now().plusMonths(monthsToAdd))
                .status("ACTIVE")
                .autoRenew(true)
                .build();

        return subscriptionRepository.save(newSub);
    }

    @Transactional
    public void cancelSubscription(Long userId) {
        Subscription currentSub = subscriptionRepository.findTopByUserIdAndStatusOrderByCreatedAtDesc(userId, "ACTIVE")
                .orElseThrow(() -> new BadRequestException("No active subscription found."));

        currentSub.setAutoRenew(false);
        subscriptionRepository.save(currentSub);
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class SubscriptionOverview {
        private Subscription subscription;
        private String effectiveStatus; // ACTIVE, PENDING_PAYMENT, EXPIRED, CANCELLED, NONE
        private boolean hasActiveSubscription;
        private boolean hasPendingPayment;
        private Long pendingSubscriptionId;
        private String pendingPlanName;
        private String pendingPlanCode;
        private String pendingOrderId;
        private String pendingTransactionReference;
        private BigDecimal pendingAmountInr;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class SubscriptionRequestInput {
        private String planCode;
        private Long planId;
        private Long startupId;
        private String billingCycle;
        private String customerName;
        private String customerEmail;
        private String customerPhone;
        private String gstin;
        private String notes;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class SubscriptionRequestConfirmation {
        private String requestReference;
        private String transactionReference;
        private Long subscriptionId;
        private Long paymentTransactionId;
        private String planName;
        private String planCode;
        private String billingCycle;
        private String durationLabel;
        private BigDecimal baseAmount;
        private Integer gstPercentage;
        private BigDecimal gstAmount;
        private BigDecimal totalAmount;
        private String currency;
        private String paymentStatus;
        private String subscriptionStatus;
        private String customerName;
        private String customerEmail;
        private String customerPhone;
        private Long startupId;
        private String startupName;
        private String gstin;
        private LocalDateTime requestedAt;
        private String message;
    }
}
