package com.venturebridge.modules.pitch;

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
@Tag(name = "Pitch Requests", description = "Founder & Investor Pitch Lifecycle Management")
public class PitchRequestController {

    private final PitchRequestService pitchRequestService;

    @PostMapping("/api/v1/pitch-requests")
    @Operation(summary = "Investor requests a pitch session with a startup")
    public ResponseEntity<ApiResponse<PitchRequestDto.Response>> createPitchRequest(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody PitchRequestDto.CreateRequest request) {
        PitchRequestDto.Response response = pitchRequestService.createPitchRequest(principal.getId(), request);
        return ResponseEntity.ok(ApiResponse.ok("Pitch request submitted successfully", response));
    }

    @GetMapping("/api/v1/founder/pitch-requests")
    @Operation(summary = "Get all pitch requests for the authenticated founder")
    public ResponseEntity<ApiResponse<List<PitchRequestDto.Response>>> getFounderPitchRequests(
            @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(ApiResponse.ok(pitchRequestService.getFounderPitchRequests(principal.getId())));
    }

    @GetMapping("/api/v1/investor/pitch-requests")
    @Operation(summary = "Get all pitch requests created by the authenticated investor")
    public ResponseEntity<ApiResponse<List<PitchRequestDto.Response>>> getInvestorPitchRequests(
            @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(ApiResponse.ok(pitchRequestService.getInvestorPitchRequests(principal.getId())));
    }

    @PutMapping("/api/v1/pitch-requests/{id}/status")
    @Operation(summary = "Update pitch request status (ACCEPTED, REJECTED, CANCELLED, COMPLETED)")
    public ResponseEntity<ApiResponse<PitchRequestDto.Response>> updateStatus(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id,
            @Valid @RequestBody PitchRequestDto.StatusUpdateRequest request) {
        PitchRequestDto.Response response = pitchRequestService.updateStatus(principal.getId(), id, request);
        return ResponseEntity.ok(ApiResponse.ok("Pitch request updated", response));
    }

    @PostMapping("/api/v1/founder/pitch-requests/{id}/accept")
    @Operation(summary = "Founder accepts pitch request")
    public ResponseEntity<ApiResponse<PitchRequestDto.Response>> acceptPitchRequest(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id,
            @RequestParam(required = false) String meetingLink) {
        PitchRequestDto.StatusUpdateRequest update = PitchRequestDto.StatusUpdateRequest.builder()
                .status(PitchRequestStatus.ACCEPTED)
                .meetingLink(meetingLink != null ? meetingLink : "https://meet.google.com/vb-pitch-" + id)
                .responseNotes("Pitch request accepted by founder.")
                .build();
        return ResponseEntity.ok(ApiResponse.ok("Pitch request accepted", pitchRequestService.updateStatus(principal.getId(), id, update)));
    }

    @PostMapping("/api/v1/founder/pitch-requests/{id}/reject")
    @Operation(summary = "Founder rejects pitch request")
    public ResponseEntity<ApiResponse<PitchRequestDto.Response>> rejectPitchRequest(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id,
            @RequestParam(required = false) String reason) {
        PitchRequestDto.StatusUpdateRequest update = PitchRequestDto.StatusUpdateRequest.builder()
                .status(PitchRequestStatus.REJECTED)
                .responseNotes(reason != null ? reason : "Currently not raising or round fully allocated.")
                .build();
        return ResponseEntity.ok(ApiResponse.ok("Pitch request rejected", pitchRequestService.updateStatus(principal.getId(), id, update)));
    }

    @RequestMapping(value = "/api/v1/founder/pitch-requests/{id}/revoke", method = {RequestMethod.POST, RequestMethod.PUT})
    @Operation(summary = "Founder revokes previously granted investor pitch deck access")
    public ResponseEntity<ApiResponse<PitchRequestDto.Response>> revokePitchAccess(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id,
            @RequestParam(required = false) String reason) {
        PitchRequestDto.StatusUpdateRequest update = PitchRequestDto.StatusUpdateRequest.builder()
                .status(PitchRequestStatus.REVOKED)
                .responseNotes(reason != null && !reason.isBlank() ? reason : "Pitch deck access revoked by founder.")
                .build();
        return ResponseEntity.ok(ApiResponse.ok("Investor pitch deck access revoked", pitchRequestService.updateStatus(principal.getId(), id, update)));
    }
}
