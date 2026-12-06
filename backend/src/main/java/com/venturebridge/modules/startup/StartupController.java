package com.venturebridge.modules.startup;

import com.venturebridge.common.ApiResponse;
import com.venturebridge.common.PagedResponse;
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
@Tag(name = "Startups", description = "Startup Management and Public Discovery")
public class StartupController {

    private final StartupService startupService;

    // Public discovery endpoints
    @GetMapping("/api/v1/startups/public")
    @Operation(summary = "Get published startups with optional filtering by industry, stage, and city")
    public ResponseEntity<ApiResponse<PagedResponse<StartupDto.Response>>> getPublicStartups(
            @RequestParam(required = false) String industry,
            @RequestParam(required = false) String stage,
            @RequestParam(required = false) String city,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        PagedResponse<StartupDto.Response> response = startupService.getPublicStartups(industry, stage, city, page, size);
        return ResponseEntity.ok(ApiResponse.ok(response));
    }

    @GetMapping("/api/v1/startups/public/featured")
    @Operation(summary = "Get top featured startups for homepage")
    public ResponseEntity<ApiResponse<List<StartupDto.Response>>> getFeaturedStartups() {
        return ResponseEntity.ok(ApiResponse.ok(startupService.getFeaturedStartups()));
    }

    @GetMapping("/api/v1/startups/public/{slug}")
    @Operation(summary = "Get startup details by slug")
    public ResponseEntity<ApiResponse<StartupDto.Response>> getStartupBySlug(@PathVariable String slug) {
        return ResponseEntity.ok(ApiResponse.ok(startupService.getStartupBySlug(slug)));
    }

    // Founder private startup management
    @GetMapping("/api/v1/founder/startups")
    @Operation(summary = "Get all startups owned by current founder")
    public ResponseEntity<ApiResponse<List<StartupDto.Response>>> getMyStartups(
            @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(ApiResponse.ok(startupService.getFounderStartups(principal.getId())));
    }

    @PostMapping("/api/v1/founder/startups")
    @Operation(summary = "Create a new startup profile (validated by subscription tier)")
    public ResponseEntity<ApiResponse<StartupDto.Response>> createStartup(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody StartupDto.CreateRequest request) {
        StartupDto.Response created = startupService.createStartup(principal.getId(), request);
        return ResponseEntity.ok(ApiResponse.ok("Startup created successfully", created));
    }

    @PutMapping("/api/v1/founder/startups/{id}")
    @Operation(summary = "Update an existing startup profile")
    public ResponseEntity<ApiResponse<StartupDto.Response>> updateStartup(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id,
            @Valid @RequestBody StartupDto.CreateRequest request) {
        StartupDto.Response updated = startupService.updateStartup(principal.getId(), id, request);
        return ResponseEntity.ok(ApiResponse.ok("Startup updated successfully", updated));
    }

    @DeleteMapping("/api/v1/founder/startups/{id}")
    @Operation(summary = "Safely soft-delete startup profile if no active dependencies exist")
    public ResponseEntity<ApiResponse<Void>> deleteStartup(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id) {
        startupService.deleteStartup(principal.getId(), id);
        return ResponseEntity.ok(ApiResponse.ok("Startup deleted safely", null));
    }

    @PutMapping("/api/v1/founder/startups/{id}/deactivate")
    @Operation(summary = "Deactivate a startup profile (removes from public discovery while preserving records)")
    public ResponseEntity<ApiResponse<StartupDto.Response>> deactivateStartup(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok("Startup deactivated successfully", startupService.deactivateStartup(principal.getId(), id)));
    }

    @PutMapping("/api/v1/founder/startups/{id}/reactivate")
    @Operation(summary = "Reactivate an inactive startup profile")
    public ResponseEntity<ApiResponse<StartupDto.Response>> reactivateStartup(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok("Startup reactivated successfully", startupService.reactivateStartup(principal.getId(), id)));
    }

    @PostMapping("/api/v1/founder/startups/{id}/verify")
    @Operation(summary = "Submit startup for statutory verification")
    public ResponseEntity<ApiResponse<StartupDto.Response>> submitVerification(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id,
            @Valid @RequestBody StartupDto.VerificationSubmitRequest request) {
        StartupDto.Response response = startupService.submitVerification(principal.getId(), id, request);
        return ResponseEntity.ok(ApiResponse.ok("Verification documents submitted successfully", response));
    }

    @GetMapping("/api/v1/founder/startups/{id}/verification-history")
    @Operation(summary = "Get verification status audit history")
    public ResponseEntity<ApiResponse<List<StartupVerificationHistory>>> getVerificationHistory(
            @PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(startupService.getVerificationHistory(id)));
    }

    @GetMapping("/api/v1/founder/startups/{id}/documents")
    @Operation(summary = "Get uploaded documents for a startup")
    public ResponseEntity<ApiResponse<List<StartupDto.DocumentInfo>>> getDocuments(
            @PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(startupService.getDocumentsForStartup(id)));
    }

    @PostMapping("/api/v1/founder/startups/{id}/documents")
    @Operation(summary = "Add uploaded document for a startup")
    public ResponseEntity<ApiResponse<StartupDto.DocumentInfo>> addDocument(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id,
            @Valid @RequestBody StartupDto.DocumentCreateRequest request) {
        StartupDto.DocumentInfo doc = startupService.addDocument(principal.getId(), id, request);
        return ResponseEntity.ok(ApiResponse.ok("Document attached successfully", doc));
    }

    @DeleteMapping("/api/v1/founder/startups/{id}/documents/{docId}")
    @Operation(summary = "Delete uploaded document for a startup")
    public ResponseEntity<ApiResponse<Void>> deleteDocument(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id,
            @PathVariable Long docId) {
        startupService.deleteDocument(principal.getId(), id, docId);
        return ResponseEntity.ok(ApiResponse.ok("Document deleted successfully", null));
    }

    // Investor prioritized discovery & bookmarking endpoints
    @GetMapping("/api/v1/investor/explore-startups")
    @Operation(summary = "Get published startups prioritized by the authenticated investor's saved interests")
    public ResponseEntity<ApiResponse<PagedResponse<StartupDto.Response>>> getInvestorExploreStartups(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(required = false) String industry,
            @RequestParam(required = false) String stage,
            @RequestParam(required = false) String city,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "100") int size) {
        PagedResponse<StartupDto.Response> response = startupService.getInvestorExploreStartups(principal.getId(), industry, stage, city, page, size);
        return ResponseEntity.ok(ApiResponse.ok(response));
    }

    @PostMapping("/api/v1/investor/saved-startups/{startupId}")
    @Operation(summary = "Bookmark / save a startup")
    public ResponseEntity<ApiResponse<Void>> saveStartup(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long startupId) {
        startupService.saveStartupForUser(principal.getId(), startupId);
        return ResponseEntity.ok(ApiResponse.ok("Startup saved to watchlist", null));
    }

    @DeleteMapping("/api/v1/investor/saved-startups/{startupId}")
    @Operation(summary = "Remove startup from watchlist")
    public ResponseEntity<ApiResponse<Void>> unsaveStartup(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long startupId) {
        startupService.unsaveStartupForUser(principal.getId(), startupId);
        return ResponseEntity.ok(ApiResponse.ok("Startup removed from watchlist", null));
    }

    @GetMapping("/api/v1/investor/saved-startups")
    @Operation(summary = "Get user's saved startups")
    public ResponseEntity<ApiResponse<List<StartupDto.Response>>> getSavedStartups(
            @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(ApiResponse.ok(startupService.getSavedStartups(principal.getId())));
    }
}
