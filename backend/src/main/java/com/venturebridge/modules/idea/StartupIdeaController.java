package com.venturebridge.modules.idea;

import com.venturebridge.common.ApiResponse;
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
@Tag(name = "Startup Ideas", description = "Structured Startup Idea Submission, Review, and Discovery")
public class StartupIdeaController {

    private final StartupIdeaService ideaService;

    // ------------------------------------------------------------------
    // FOUNDER ENDPOINTS
    // ------------------------------------------------------------------
    @GetMapping("/api/v1/founder/ideas")
    @Operation(summary = "List startup ideas submitted or drafted by the authenticated founder")
    public ResponseEntity<ApiResponse<List<StartupIdeaDto.Response>>> getFounderIdeas(
            @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(ApiResponse.ok(ideaService.getFounderIdeas(principal.getId())));
    }

    @GetMapping("/api/v1/founder/ideas/{id}")
    @Operation(summary = "Get a single startup idea owned by the authenticated founder")
    public ResponseEntity<ApiResponse<StartupIdeaDto.Response>> getFounderIdea(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(ideaService.getFounderIdeaById(principal.getId(), id)));
    }

    @PostMapping("/api/v1/founder/ideas")
    @Operation(summary = "Create a startup idea draft or submit directly for review")
    public ResponseEntity<ApiResponse<StartupIdeaDto.Response>> createIdea(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody StartupIdeaDto.UpsertRequest request) {
        StartupIdeaDto.Response created = ideaService.createIdea(principal.getId(), request);
        String msg = created.getSubmissionStatus() == IdeaSubmissionStatus.SUBMITTED
                ? "Startup idea submitted for Admin review"
                : "Startup idea saved as draft";
        return ResponseEntity.ok(ApiResponse.ok(msg, created));
    }

    @PutMapping("/api/v1/founder/ideas/{id}")
    @Operation(summary = "Update a founder's draft or rejected startup idea")
    public ResponseEntity<ApiResponse<StartupIdeaDto.Response>> updateIdea(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id,
            @Valid @RequestBody StartupIdeaDto.UpsertRequest request) {
        StartupIdeaDto.Response updated = ideaService.updateIdea(principal.getId(), id, request);
        String msg = updated.getSubmissionStatus() == IdeaSubmissionStatus.SUBMITTED
                ? "Startup idea submitted for Admin review"
                : "Startup idea draft updated";
        return ResponseEntity.ok(ApiResponse.ok(msg, updated));
    }

    @PostMapping("/api/v1/founder/ideas/{id}/submit")
    @Operation(summary = "Submit a drafted startup idea for Admin approval")
    public ResponseEntity<ApiResponse<StartupIdeaDto.Response>> submitIdea(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok("Startup idea submitted for review", ideaService.submitIdea(principal.getId(), id)));
    }

    @DeleteMapping("/api/v1/founder/ideas/{id}")
    @Operation(summary = "Delete a DRAFT or REJECTED startup idea")
    public ResponseEntity<ApiResponse<Void>> deleteIdea(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id) {
        ideaService.deleteIdea(principal.getId(), id);
        return ResponseEntity.ok(ApiResponse.ok("Startup idea deleted", null));
    }

    // ------------------------------------------------------------------
    // INVESTOR DISCOVERY ENDPOINTS (APPROVED IDEAS ONLY)
    // ------------------------------------------------------------------
    @GetMapping("/api/v1/investor/ideas")
    @Operation(summary = "Discover approved startup ideas with search and sector/stage/location filters")
    public ResponseEntity<ApiResponse<List<StartupIdeaDto.Response>>> getInvestorIdeas(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String industry,
            @RequestParam(required = false) String stage,
            @RequestParam(required = false) String location) {
        return ResponseEntity.ok(ApiResponse.ok(
                ideaService.getApprovedIdeasForInvestor(principal.getId(), search, industry, stage, location)));
    }

    @GetMapping("/api/v1/investor/ideas/{id}")
    @Operation(summary = "Get structured profile details for an approved startup idea")
    public ResponseEntity<ApiResponse<StartupIdeaDto.Response>> getInvestorIdeaDetail(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(ideaService.getApprovedIdeaDetailForInvestor(principal.getId(), id)));
    }

    @PostMapping("/api/v1/investor/ideas/{id}/interest")
    @Operation(summary = "Express investor interest in an approved startup idea")
    public ResponseEntity<ApiResponse<StartupIdeaDto.Response>> expressInterest(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id,
            @Valid @RequestBody(required = false) StartupIdeaDto.InterestRequest request) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Interest recorded and founder notified",
                ideaService.expressInvestorInterest(principal.getId(), id, request)));
    }

    // ------------------------------------------------------------------
    // CUSTOMER DISCOVERY ENDPOINTS (APPROVED IDEAS ONLY, NO INVESTMENT INFO)
    // ------------------------------------------------------------------
    @GetMapping("/api/v1/customer/ideas")
    @Operation(summary = "Discover approved startup/product ideas for customers")
    public ResponseEntity<ApiResponse<List<StartupIdeaDto.CustomerResponse>>> getCustomerIdeas(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String industry,
            @RequestParam(required = false) String stage,
            @RequestParam(required = false) String location) {
        return ResponseEntity.ok(ApiResponse.ok(ideaService.getApprovedIdeasForCustomer(search, industry, stage, location)));
    }

    @GetMapping("/api/v1/customer/ideas/{id}")
    @Operation(summary = "Get customer-safe details for an approved startup/product idea")
    public ResponseEntity<ApiResponse<StartupIdeaDto.CustomerResponse>> getCustomerIdeaDetail(
            @PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(ideaService.getApprovedIdeaDetailForCustomer(id)));
    }

    // ------------------------------------------------------------------
    // ADMIN REVIEW ENDPOINTS
    // ------------------------------------------------------------------
    @GetMapping("/api/v1/admin/ideas")
    @Operation(summary = "List startup ideas for Admin review by submission status")
    public ResponseEntity<ApiResponse<List<StartupIdeaDto.Response>>> getAdminIdeas(
            @RequestParam(required = false, defaultValue = "ALL") String status) {
        return ResponseEntity.ok(ApiResponse.ok(ideaService.getAdminIdeas(status)));
    }

    @GetMapping("/api/v1/admin/ideas/{id}")
    @Operation(summary = "Inspect full startup idea details for Admin review")
    public ResponseEntity<ApiResponse<StartupIdeaDto.Response>> getAdminIdeaDetail(
            @PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(ideaService.getAdminIdeaDetail(id)));
    }

    @PutMapping("/api/v1/admin/ideas/{id}/review")
    @Operation(summary = "Approve or reject a submitted startup idea with optional/required feedback")
    public ResponseEntity<ApiResponse<StartupIdeaDto.Response>> reviewIdea(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id,
            @Valid @RequestBody StartupIdeaDto.ReviewRequest request) {
        StartupIdeaDto.Response reviewed = ideaService.reviewIdea(principal.getId(), id, request);
        return ResponseEntity.ok(ApiResponse.ok(
                reviewed.getSubmissionStatus() == IdeaSubmissionStatus.APPROVED
                        ? "Startup idea approved"
                        : "Startup idea rejected with feedback",
                reviewed));
    }
}
