package com.venturebridge.modules.messaging;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

public class MessageDto {

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class SendRequest {
        @NotNull(message = "Recipient ID is required")
        private Long recipientId;

        @NotBlank(message = "Content is required")
        private String content;

        private String messageType;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class Response {
        private Long id;
        private Long senderId;
        private String senderName;
        private Long recipientId;
        private String recipientName;
        private String content;
        private Boolean isRead;
        private String messageType;
        private LocalDateTime createdAt;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class ConversationSummary {
        private Long partnerId;
        private String partnerName;
        private String partnerEmail;
        private String partnerRole;
        private String partnerStartupName;
        private String partnerLogoUrl;
        private String lastMessage;
        private LocalDateTime lastMessageTime;
        private Long unreadCount;
    }
}
