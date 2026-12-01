package com.venturebridge.modules.pitch;

import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

public class PitchRequestDto {

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class CreateRequest {
        @NotNull(message = "Startup ID is required")
        private Long startupId;

        private Long recipientId; // Optional fallback for founderId
        private String investmentRange;
        private String notes;
        private LocalDateTime preferredDate;
        private String scheduledTime; // String ISO format fallback
        private Integer durationMinutes;
        private String meetingType;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class StatusUpdateRequest {
        @NotNull(message = "Status is required")
        private PitchRequestStatus status;
        private String meetingLink;
        private String responseNotes;
        private LocalDateTime scheduledDate;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class Response {
        private Long id;
        private Long investorId;
        private String investorName;
        private String investorEmail;
        private String investorFirm;
        private String investorBio;
        private String investorLocation;
        private Long startupId;
        private String startupName;
        private Long founderId;
        private String founderName;
        private String founderEmail;
        private PitchRequestStatus status;
        private String investmentRange;
        private String notes;
        private LocalDateTime preferredDate;
        private Integer durationMinutes;
        private String meetingType;
        private String meetingLink;
        private String responseNotes;
        private LocalDateTime accessGrantedAt;
        private LocalDateTime accessRevokedAt;
        private String revocationReason;
        private LocalDateTime createdAt;
        private LocalDateTime updatedAt;
    }
}
