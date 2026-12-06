package com.venturebridge.modules.admin;

import com.venturebridge.common.ApiResponse;
import com.venturebridge.common.PagedResponse;
import com.venturebridge.modules.startup.StartupDto;
import com.venturebridge.modules.startup.StartupService;
import com.venturebridge.modules.startup.StartupVerificationHistory;
import com.venturebridge.modules.user.User;
import com.venturebridge.security.UserPrincipal;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/admin")
@RequiredArgsConstructor
@Tag(name = "Admin Portal", description = "Platform Administration and Governance")
public class AdminController {

    private final AdminService adminService;
    private final StartupService startupService;
    private final com.venturebridge.modules.customer.ProcurementQueryService procurementQueryService;

    @GetMapping("/stats")
    @Operation(summary = "Get platform-wide overview statistics")
    public ResponseEntity<ApiResponse<AdminDto.PlatformStats>> getStats() {
        return ResponseEntity.ok(ApiResponse.ok(adminService.getPlatformStats()));
    }

    @GetMapping("/users")
    @Operation(summary = "Get list of registered users with role, status, and search filters")
    public ResponseEntity<ApiResponse<PagedResponse<User>>> getUsers(
            @RequestParam(required = false) String role,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "15") int size) {
        return ResponseEntity.ok(ApiResponse.ok(adminService.getUsers(role, status, search, page, size)));
    }

    @GetMapping("/users/{id}/details")
    @Operation(summary = "Get detailed user registration info and associated startups")
    public ResponseEntity<ApiResponse<AdminDto.UserDetailResponse>> getUserDetails(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(adminService.getUserDetails(id)));
    }

    @PutMapping("/users/{id}")
    @Operation(summary = "Edit supported user account fields")
    public ResponseEntity<ApiResponse<User>> updateUserDetails(
            @PathVariable Long id,
            @RequestBody AdminDto.UserUpdateRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("User profile updated", adminService.updateUserDetails(id, request)));
    }

    @PutMapping("/users/{id}/status")
    @Operation(summary = "Activate, deactivate, or verify a user account")
    public ResponseEntity<ApiResponse<User>> updateUserStatus(
            @PathVariable Long id,
            @RequestBody AdminDto.UserStatusUpdate update) {
        return ResponseEntity.ok(ApiResponse.ok("User status updated", adminService.updateUserStatus(id, update)));
    }

    @PutMapping("/startups/{id}/moderate")
    @Operation(summary = "Verify, feature, or publish/unpublish a startup profile")
    public ResponseEntity<ApiResponse<StartupDto.Response>> moderateStartup(
            @PathVariable Long id,
            @RequestBody AdminDto.StartupModerationUpdate update) {
        return ResponseEntity.ok(ApiResponse.ok("Startup updated", adminService.moderateStartup(id, update)));
    }

    @GetMapping("/verifications")
    @Operation(summary = "Get startups by statutory verification status (PENDING, VERIFIED, REJECTED, RESUBMISSION_REQUIRED, or ALL)")
    public ResponseEntity<ApiResponse<List<StartupDto.Response>>> getVerifications(
            @RequestParam(required = false, defaultValue = "ALL") String status) {
        return ResponseEntity.ok(ApiResponse.ok(startupService.getStartupsByVerificationStatus(status)));
    }

    @PutMapping("/verifications/{id}/review")
    @Operation(summary = "Review and approve/reject startup statutory verification")
    public ResponseEntity<ApiResponse<StartupDto.Response>> reviewVerification(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id,
            @Valid @RequestBody StartupDto.VerificationReviewRequest request) {
        StartupDto.Response response = startupService.reviewVerification(principal.getId(), id, request);
        return ResponseEntity.ok(ApiResponse.ok("Verification review recorded successfully", response));
    }

    @GetMapping("/verifications/{id}/history")
    @Operation(summary = "Get verification history for a startup")
    public ResponseEntity<ApiResponse<List<StartupVerificationHistory>>> getVerificationHistory(
            @PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(startupService.getVerificationHistory(id)));
    }

    @GetMapping("/verifications/{id}/documents")
    @Operation(summary = "Get verification documents for a startup")
    public ResponseEntity<ApiResponse<List<StartupDto.DocumentInfo>>> getVerificationDocuments(
            @PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(startupService.getDocumentsForStartup(id)));
    }

    @GetMapping("/payments")
    @Operation(summary = "Get payment transactions for admin audit ledger with optional status & search filters")
    public ResponseEntity<ApiResponse<List<com.venturebridge.modules.payment.PaymentTransaction>>> getRecentPayments(
            @RequestParam(defaultValue = "100") int size,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String search) {
        return ResponseEntity.ok(ApiResponse.ok(adminService.getRecentPayments(size, status, search)));
    }

    @GetMapping("/billing/pending-requests")
    @Operation(summary = "Get pending subscription payment requests awaiting manual admin verification")
    public ResponseEntity<ApiResponse<List<com.venturebridge.modules.payment.PaymentTransaction>>> getPendingPaymentRequests() {
        return ResponseEntity.ok(ApiResponse.ok(adminService.getPendingPaymentRequests()));
    }

    @PostMapping("/billing/payments/{txId}/confirm")
    @Operation(summary = "Manually confirm receipt of payment as PAID and activate the subscription")
    public ResponseEntity<ApiResponse<com.venturebridge.modules.payment.PaymentTransaction>> confirmManualPayment(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long txId,
            @RequestBody AdminDto.ManualPaymentConfirmRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Payment verified and subscription activated",
                adminService.confirmManualPayment(principal.getId(), txId, request)));
    }

    @PostMapping("/billing/payments/{txId}/status")
    @Operation(summary = "Record payment FAILED or REFUNDED status")
    public ResponseEntity<ApiResponse<com.venturebridge.modules.payment.PaymentTransaction>> updatePaymentStatus(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long txId,
            @RequestBody AdminDto.PaymentStatusUpdateRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Payment status updated",
                adminService.updatePaymentStatus(principal.getId(), txId, request)));
    }

    @GetMapping("/billing/audit-logs")
    @Operation(summary = "Get payment verification and subscription lifecycle audit history")
    public ResponseEntity<ApiResponse<List<com.venturebridge.modules.payment.PaymentAuditLog>>> getPaymentAuditLogs() {
        return ResponseEntity.ok(ApiResponse.ok(adminService.getPaymentAuditLogs()));
    }

    @GetMapping("/subscriptions")
    @Operation(summary = "Get all founder subscriptions")
    public ResponseEntity<ApiResponse<List<com.venturebridge.modules.subscription.Subscription>>> getAllSubscriptions() {
        return ResponseEntity.ok(ApiResponse.ok(adminService.getAllSubscriptions()));
    }

    @PutMapping("/subscriptions/{id}/status")
    @Operation(summary = "Renew, cancel, or expire a subscription (requires confirmed payment for pending requests)")
    public ResponseEntity<ApiResponse<com.venturebridge.modules.subscription.Subscription>> updateSubscriptionStatus(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id,
            @RequestBody AdminDto.SubscriptionStatusUpdateRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Subscription updated",
                adminService.updateSubscriptionStatus(principal.getId(), id, request)));
    }

    @PutMapping("/plans/{id}")
    @Operation(summary = "Update subscription plan pricing in INR")
    public ResponseEntity<ApiResponse<com.venturebridge.modules.subscription.SubscriptionPlan>> updatePlan(
            @PathVariable Long id,
            @RequestBody PlanUpdateRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Plan updated", adminService.updatePlanPricing(id, request.getPriceMonthly(), request.getPriceAnnual())));
    }

    @GetMapping("/reports")
    @Operation(summary = "Get moderation reports and complaints")
    public ResponseEntity<ApiResponse<List<Report>>> getReports() {
        return ResponseEntity.ok(ApiResponse.ok(adminService.getAllReports()));
    }

    @PutMapping("/reports/{id}/status")
    @Operation(summary = "Update moderation report status")
    public ResponseEntity<ApiResponse<Report>> updateReportStatus(
            @PathVariable Long id,
            @RequestParam String status,
            @RequestBody(required = false) ReportUpdateBody body) {
        return ResponseEntity.ok(ApiResponse.ok("Report updated", adminService.updateReportStatus(
                id, status, body != null ? body.getAdminResponse() : null, body != null ? body.getAdminNotes() : null)));
    }

    @GetMapping("/procurement-queries")
    @Operation(summary = "Get all customer procurement queries for Admin desk")
    public ResponseEntity<ApiResponse<List<com.venturebridge.modules.customer.ProcurementQueryDto.AdminResponse>>> getProcurementQueries(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String search) {
        return ResponseEntity.ok(ApiResponse.ok(procurementQueryService.getAllQueriesForAdmin(status, search)));
    }

    @GetMapping("/procurement-queries/{id}")
    @Operation(summary = "Get single procurement query details for Admin")
    public ResponseEntity<ApiResponse<com.venturebridge.modules.customer.ProcurementQueryDto.AdminResponse>> getProcurementQueryDetail(
            @PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(procurementQueryService.getAdminQueryDetail(id)));
    }

    @PutMapping("/procurement-queries/{id}")
    @Operation(summary = "Update procurement query status, add admin note or response")
    public ResponseEntity<ApiResponse<com.venturebridge.modules.customer.ProcurementQueryDto.AdminResponse>> updateProcurementQuery(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id,
            @RequestBody com.venturebridge.modules.customer.ProcurementQueryDto.StatusUpdateRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Procurement query updated",
                procurementQueryService.updateQueryStatus(principal.getId(), id, request)));
    }

    @lombok.Data
    public static class PlanUpdateRequest {
        private java.math.BigDecimal priceMonthly;
        private java.math.BigDecimal priceAnnual;
    }

    @lombok.Data
    public static class ReportUpdateBody {
        private String adminResponse;
        private String adminNotes;
    }
}
