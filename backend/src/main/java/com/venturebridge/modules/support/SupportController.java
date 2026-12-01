package com.venturebridge.modules.support;

import com.venturebridge.common.ApiResponse;
import com.venturebridge.modules.admin.AdminService;
import com.venturebridge.modules.admin.Report;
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
@RequiredArgsConstructor
@Tag(name = "Support & Complaints", description = "Help & Support Tickets and Complaint Reports")
public class SupportController {

    private final SupportService supportService;
    private final AdminService adminService;

    // Authenticated user endpoints (Founder, Investor, Customer)
    @PostMapping("/api/v1/support/tickets")
    @Operation(summary = "Raise a new Help & Support ticket")
    public ResponseEntity<ApiResponse<SupportDto.TicketResponse>> createTicket(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody SupportDto.CreateTicketRequest request) {
        SupportDto.TicketResponse response = supportService.createTicket(principal.getId(), request);
        return ResponseEntity.ok(ApiResponse.ok("Support ticket submitted: " + response.getReferenceId(), response));
    }

    @GetMapping("/api/v1/support/tickets")
    @Operation(summary = "List support tickets raised by the current user")
    public ResponseEntity<ApiResponse<List<SupportDto.TicketResponse>>> getMyTickets(
            @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(ApiResponse.ok(supportService.getMyTickets(principal.getId())));
    }

    @GetMapping("/api/v1/support/tickets/{id}")
    @Operation(summary = "View full ticket details and conversation history for current user")
    public ResponseEntity<ApiResponse<SupportDto.TicketResponse>> getMyTicketDetail(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(supportService.getMyTicketDetail(principal.getId(), id)));
    }

    @PostMapping("/api/v1/support/tickets/{id}/reply")
    @Operation(summary = "Reply to an existing support ticket owned by current user")
    public ResponseEntity<ApiResponse<SupportDto.TicketResponse>> replyToTicket(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id,
            @Valid @RequestBody SupportDto.ReplyRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Reply sent", supportService.replyAsUser(principal.getId(), id, request)));
    }

    @PostMapping("/api/v1/reports")
    @Operation(summary = "Submit a platform complaint or report")
    public ResponseEntity<ApiResponse<Report>> submitComplaint(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody SupportDto.CreateReportRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Complaint submitted", adminService.createReport(principal.getId(), request)));
    }

    @GetMapping("/api/v1/reports/my")
    @Operation(summary = "Get complaints submitted by the current user")
    public ResponseEntity<ApiResponse<List<Report>>> getMyComplaints(
            @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(ApiResponse.ok(adminService.getReportsByUser(principal.getId())));
    }

    // Admin management endpoints
    @GetMapping("/api/v1/admin/support-tickets")
    @Operation(summary = "List all Help & Support tickets for Admin")
    public ResponseEntity<ApiResponse<List<SupportDto.TicketResponse>>> getAllTicketsForAdmin(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String role,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String search) {
        return ResponseEntity.ok(ApiResponse.ok(supportService.getAllTicketsForAdmin(status, role, category, search)));
    }

    @GetMapping("/api/v1/admin/support-tickets/{id}")
    @Operation(summary = "Get full support ticket details for Admin")
    public ResponseEntity<ApiResponse<SupportDto.TicketResponse>> getAdminTicketDetail(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(supportService.getAdminTicketDetail(id)));
    }

    @PostMapping("/api/v1/admin/support-tickets/{id}/reply")
    @Operation(summary = "Reply as Admin to a user support ticket")
    public ResponseEntity<ApiResponse<SupportDto.TicketResponse>> adminReply(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id,
            @Valid @RequestBody SupportDto.ReplyRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Admin response sent", supportService.replyAsAdmin(principal.getId(), id, request)));
    }

    @PutMapping("/api/v1/admin/support-tickets/{id}/status")
    @Operation(summary = "Update support ticket status as Admin")
    public ResponseEntity<ApiResponse<SupportDto.TicketResponse>> updateTicketStatus(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id,
            @Valid @RequestBody SupportDto.StatusUpdateRequest request) {
        return ResponseEntity.ok(ApiResponse.ok("Ticket status updated", supportService.updateTicketStatus(principal.getId(), id, request)));
    }
}
