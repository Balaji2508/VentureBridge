package com.venturebridge.modules.subscription;

import com.venturebridge.common.BadRequestException;
import com.venturebridge.common.ResourceNotFoundException;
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
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class SubscriptionService {

    private final SubscriptionPlanRepository planRepository;
    private final SubscriptionRepository subscriptionRepository;
    private final PaymentTransactionRepository paymentTransactionRepository;
    private final UserRepository userRepository;
    private final StartupRepository startupRepository;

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
                }
                latestRelevant = s;
                break;
            }
        }

        if (latestRelevant == null) {
            latestRelevant = allSubs.stream()
                    .filter(s -> "EXPIRED".equalsIgnoreCase(s.getStatus()) || "CANCELLED".equalsIgnoreCase(s.getStatus()))
                    .findFirst()
                    .orElse(null);
        }

        String effectiveStatus = "NONE";
        boolean hasActive = false;
        if (latestRelevant != null) {
            effectiveStatus = latestRelevant.getStatus() != null ? latestRelevant.getStatus().toUpperCase() : "NONE";
            hasActive = "ACTIVE".equals(effectiveStatus);
        }

        return SubscriptionOverview.builder()
                .subscription(latestRelevant)
                .effectiveStatus(effectiveStatus)
                .hasActiveSubscription(hasActive)
                .hasPendingPayment(false)
                .pendingPlanName(null)
                .pendingPlanCode(null)
                .pendingOrderId(null)
                .pendingAmountInr(null)
                .build();
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class SubscriptionOverview {
        private Subscription subscription;
        private String effectiveStatus; // ACTIVE, EXPIRED, CANCELLED, NONE
        private boolean hasActiveSubscription;
        private boolean hasPendingPayment;
        private String pendingPlanName;
        private String pendingPlanCode;
        private String pendingOrderId;
        private BigDecimal pendingAmountInr;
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
            throw new BadRequestException("This plan requires Razorpay payment verification before activation.");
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
            // Cancel only previous active subscription for this startup
            subscriptionRepository.findTopByUserIdAndStartupIdAndStatusOrderByIdDesc(userId, startupId, "ACTIVE")
                    .ifPresent(oldSub -> {
                        oldSub.setStatus("CANCELLED");
                        subscriptionRepository.save(oldSub);
                    });
        } else {
            // Cancel previous active account-level subscription (preserve startup-scoped subscriptions on other startups)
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
}
