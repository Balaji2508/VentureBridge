package com.venturebridge.modules.subscription;

import com.venturebridge.common.ApiResponse;
import com.venturebridge.security.UserPrincipal;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequiredArgsConstructor
@Tag(name = "Subscriptions", description = "Founder Plan Subscription Management")
public class SubscriptionController {

    private final SubscriptionService subscriptionService;

    @GetMapping("/api/v1/plans")
    @Operation(summary = "Get all available subscription plans")
    public ResponseEntity<ApiResponse<List<SubscriptionPlan>>> getPlans() {
        return ResponseEntity.ok(ApiResponse.ok(subscriptionService.getAllActivePlans()));
    }

    @GetMapping("/api/v1/founder/subscriptions/current")
    @Operation(summary = "Get founder's current active subscription (optionally scoped by startupId)")
    public ResponseEntity<ApiResponse<Subscription>> getCurrentSubscription(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(required = false) Long startupId) {
        return ResponseEntity.ok(ApiResponse.ok(subscriptionService.getCurrentSubscription(principal.getId(), startupId)));
    }

    @GetMapping("/api/v1/founder/subscriptions/list")
    @Operation(summary = "Get all subscriptions owned by the authenticated founder across startups")
    public ResponseEntity<ApiResponse<List<Subscription>>> getFounderSubscriptions(
            @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(ApiResponse.ok(subscriptionService.getFounderSubscriptions(principal.getId())));
    }

    @GetMapping("/api/v1/founder/subscriptions/overview")
    @Operation(summary = "Get comprehensive founder subscription status including expired and pending payments")
    public ResponseEntity<ApiResponse<SubscriptionService.SubscriptionOverview>> getSubscriptionOverview(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(required = false) Long startupId) {
        return ResponseEntity.ok(ApiResponse.ok(subscriptionService.getSubscriptionOverview(principal.getId(), startupId)));
    }

    @PostMapping("/api/v1/founder/subscriptions/request")
    @Operation(summary = "Submit a subscription request in PENDING_PAYMENT state awaiting manual payment verification")
    public ResponseEntity<ApiResponse<SubscriptionService.SubscriptionRequestConfirmation>> submitSubscriptionRequest(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestBody SubscriptionService.SubscriptionRequestInput request) {
        SubscriptionService.SubscriptionRequestConfirmation confirmation =
                subscriptionService.createSubscriptionRequest(principal.getId(), request);
        return ResponseEntity.ok(ApiResponse.ok("Subscription request submitted cleanly (PENDING_PAYMENT)", confirmation));
    }

    @PostMapping("/api/v1/founder/subscriptions/activate-free")
    @Operation(summary = "Confirm and activate a free-tier subscription plan without payment")
    public ResponseEntity<ApiResponse<Subscription>> activateFreeSubscription(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestBody UpgradeRequest request) {
        Subscription sub = subscriptionService.activateFreeSubscription(
                principal.getId(), request.getPlanCode(), request.getBillingCycle(), request.getStartupId());
        return ResponseEntity.ok(ApiResponse.ok("Free subscription plan activated successfully", sub));
    }

    @PostMapping("/api/v1/founder/subscriptions/upgrade")
    @Operation(summary = "Upgrade / switch free subscription plan (paid plans require payment confirmation)")
    public ResponseEntity<ApiResponse<Subscription>> upgradeSubscription(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestBody UpgradeRequest request) {
        Subscription sub = subscriptionService.activateFreeSubscription(
                principal.getId(), request.getPlanCode(), request.getBillingCycle(), request.getStartupId());
        return ResponseEntity.ok(ApiResponse.ok("Subscription updated successfully", sub));
    }

    @PostMapping("/api/v1/founder/subscriptions/cancel")
    @Operation(summary = "Cancel auto-renewal for current subscription")
    public ResponseEntity<ApiResponse<Void>> cancelSubscription(
            @AuthenticationPrincipal UserPrincipal principal) {
        subscriptionService.cancelSubscription(principal.getId());
        return ResponseEntity.ok(ApiResponse.ok("Auto-renewal cancelled successfully", null));
    }

    @Data
    public static class UpgradeRequest {
        private String planCode;
        private String billingCycle;
        private Long startupId;
    }
}
