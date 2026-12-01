package com.venturebridge.modules.appointment;

import com.fasterxml.jackson.annotation.JsonAlias;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

public class AppointmentDto {

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class BookRequest {
        @JsonAlias({"hostUserId", "recipientId"})
        private Long hostUserId;
        private Long recipientId;

        private Long startupId;
        private Long productId;

        private String title;

        @JsonAlias({"appointmentType", "meetingType"})
        private AppointmentType appointmentType;

        private LocalDateTime startTime;
        private LocalDateTime endTime;

        private String scheduledTime; // ISO format fallback
        private Integer durationMinutes;

        private String notes;
        private String meetingLink;

        public Long getEffectiveHostUserId() {
            if (hostUserId != null) return hostUserId;
            return recipientId;
        }

        public AppointmentType getEffectiveAppointmentType() {
            if (appointmentType != null) return appointmentType;
            return AppointmentType.INVESTOR_PITCH;
        }

        public String getEffectiveTitle() {
            if (title != null && !title.isBlank()) return title;
            return "Startup Pitch Meeting";
        }
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class StatusUpdateRequest {
        private AppointmentStatus status;
        private LocalDateTime newStartTime;
        private LocalDateTime newEndTime;
        private String notes;
        private String meetingLink;
        private String reason;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class Response {
        private Long id;
        private Long hostUserId;
        private String hostName;
        private String hostEmail;
        private String hostRole;

        private Long attendeeUserId;
        private String attendeeName;
        private String attendeeEmail;
        private String attendeeRole;

        // Frontend compatibility aliases
        private Long requesterId;
        private String requesterName;
        private String requesterEmail;
        private String requesterRole;

        private Long recipientId;
        private String recipientName;
        private String recipientEmail;

        private Long startupId;
        private String startupName;
        private Long productId;
        private String productName;
        private String title;
        private AppointmentType appointmentType;
        private String meetingType; // String alias

        private LocalDateTime startTime;
        private LocalDateTime endTime;
        private LocalDateTime scheduledTime; // Alias
        private Integer durationMinutes;

        private AppointmentStatus status;
        private String meetingLink;
        private String notes;
        private LocalDateTime createdAt;
        private LocalDateTime updatedAt;
    }
}
