package com.venturebridge.modules.customer;

import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public class ProcurementQueryDto {

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class SubmitRequest {
        @NotBlank(message = "Subject is required")
        private String subject;

        private String category; // VENDOR_DILIGENCE, CUSTOM_PRICING, DEMO_COORDINATION, RFP_MEDIATION, CONTRACT_SLA, OTHER

        private Long startupId;
        private Long productId;

        @NotBlank(message = "Requirement description is required")
        private String description;

        private Integer quantity;
        private BigDecimal budgetInr;
        private String timeline;
        private String contactEmail;
        private String contactPhone;
        private String attachmentUrl;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class StatusUpdateRequest {
        private String status; // SUBMITTED, UNDER_REVIEW, NEEDS_INFORMATION, IN_PROGRESS, RESOLVED, REJECTED, CLOSED
        private String adminNotes;
        private String adminResponse;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class CustomerResponse {
        private Long id;
        private String referenceId;
        private Long customerId;
        private String customerName;
        private String customerEmail;
        private Long startupId;
        private String startupName;
        private Long productId;
        private String productName;
        private String subject;
        private String category;
        private String description;
        private Integer quantity;
        private BigDecimal budgetInr;
        private String timeline;
        private String contactEmail;
        private String contactPhone;
        private String attachmentUrl;
        private String status;
        private String adminResponse;
        private LocalDateTime createdAt;
        private LocalDateTime updatedAt;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class AdminResponse {
        private Long id;
        private String referenceId;
        private Long customerId;
        private String customerName;
        private String customerEmail;
        private String customerPhone;
        private Long startupId;
        private String startupName;
        private Long productId;
        private String productName;
        private String subject;
        private String category;
        private String description;
        private Integer quantity;
        private BigDecimal budgetInr;
        private String timeline;
        private String contactEmail;
        private String contactPhone;
        private String attachmentUrl;
        private String status;
        private String adminNotes;
        private String adminResponse;
        private Long assignedAdminId;
        private String assignedAdminName;
        private LocalDateTime createdAt;
        private LocalDateTime updatedAt;
    }
}
