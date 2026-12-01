package com.venturebridge.modules.support;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;

public class SupportDto {

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class CreateTicketRequest {
        @NotBlank(message = "Please select a support category.")
        private String category;

        @NotBlank(message = "Please enter a ticket subject.")
        @Size(max = 200, message = "Subject must not exceed 200 characters.")
        private String subject;

        @NotBlank(message = "Please provide a detailed description of your issue.")
        private String description;

        private String attachmentUrl;
        private String attachmentName;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ReplyRequest {
        @NotBlank(message = "Reply message cannot be empty.")
        private String message;

        private String status;
        private String adminNotes;
        private String attachmentUrl;
        private String attachmentName;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class StatusUpdateRequest {
        @NotBlank(message = "Ticket status is required.")
        private String status;

        private String adminNotes;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class MessageResponse {
        private Long id;
        private Long ticketId;
        private Long senderId;
        private String senderName;
        private String senderEmail;
        private String senderRole;
        private String message;
        private String attachmentUrl;
        private String attachmentName;
        private LocalDateTime createdAt;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class TicketResponse {
        private Long id;
        private String referenceId;
        private Long requesterId;
        private String requesterName;
        private String requesterEmail;
        private String requesterRole;
        private String category;
        private String subject;
        private String description;
        private String attachmentUrl;
        private String attachmentName;
        private String status;
        private String assignedAdminName;
        private String adminNotes;
        private List<MessageResponse> messages;
        private LocalDateTime createdAt;
        private LocalDateTime updatedAt;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class CreateReportRequest {
        @NotBlank(message = "Please select a complaint category.")
        private String category;

        @NotBlank(message = "Please enter a subject/reason for the complaint.")
        @Size(max = 150, message = "Reason must not exceed 150 characters.")
        private String reason;

        @NotBlank(message = "Please provide complaint details.")
        private String details;

        private Long reportedStartupId;
        private Long reportedUserId;
    }
}
