package com.venturebridge.modules.startup;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.PastOrPresent;
import jakarta.validation.constraints.Pattern;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public class StartupDto {

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class CreateRequest {
        @NotBlank(message = "Startup name is required.")
        private String name;

        @NotBlank(message = "Short description is required.")
        private String shortDescription;

        private String fullDescription;

        @NotBlank(message = "Industry sector is required.")
        private String industry;

        private Long categoryId;
        private String website;
        private Integer foundingYear;
        private String headquarters;
        private String state;
        private String city;

        @Pattern(regexp = "^$|^[1-9][0-9]{5}$", message = "PIN code must be a valid 6-digit Indian postal code.")
        private String pincode;

        private Integer teamSize;
        private String businessModel;
        private String targetMarket;

        // Indian Statutory & Entity fields
        private String entityType;
        private String cinLlpin;

        @Pattern(regexp = "^$|^[A-Z]{5}[0-9]{4}[A-Z]{1}$", message = "Enter a valid 10-character Company PAN (e.g. AABCN1234F).")
        private String companyPan;

        @PastOrPresent(message = "Incorporation date cannot be in the future.")
        private LocalDate incorporationDate;

        private String registeredAddress;
        private String dpiitRecognitionNumber;
        private String dpiitCertificateUrl;
        private String incorporationCertificateUrl;

        @Builder.Default
        private String fundingStage = "Seed";

        @Builder.Default
        @DecimalMin(value = "0.0", inclusive = true, message = "Funding amount must be 0 or greater.")
        private BigDecimal fundingAmountRequired = BigDecimal.ZERO;

        private String currentTraction;

        @Builder.Default
        @DecimalMin(value = "0.0", inclusive = true, message = "Valuation must be 0 or greater.")
        private BigDecimal valuation = BigDecimal.ZERO;

        private String logoUrl;
        private String bannerUrl;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class VerificationSubmitRequest {
        @NotBlank(message = "Business entity type is required.")
        private String entityType; // Private Limited Company, LLP, Registered Partnership Firm, Cooperative Society, Other

        private String cinLlpin; // Required for Pvt Ltd / LLP

        @NotBlank(message = "Company PAN is required.")
        @Pattern(regexp = "^[A-Z]{5}[0-9]{4}[A-Z]{1}$", message = "Enter a valid 10-character Company PAN (e.g. AABCN1234F).")
        private String companyPan;

        @PastOrPresent(message = "Incorporation date cannot be in the future.")
        private LocalDate incorporationDate;

        @NotBlank(message = "Registered office address is required.")
        private String registeredAddress;

        private String dpiitRecognitionNumber; // Optional Startup India recognition
        private String dpiitCertificateUrl;
        private String incorporationCertificateUrl; // Certificate of Incorporation
        private String panCertificateUrl;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class DocumentInfo {
        private Long id;
        private Long startupId;
        private String title;
        private String description;
        private String documentType; // INCORPORATION_CERTIFICATE, DPIIT_CERTIFICATE, PAN_CARD, PITCH_DECK, OTHER
        private String filePath;
        private String originalFilename;
        private String contentType;
        private Long fileSize;
        private Integer versionNumber;
        private Boolean isActive;
        private Boolean isPrivate;
        private LocalDateTime archivedAt;
        private LocalDateTime createdAt;
        private LocalDateTime updatedAt;
        private String status; // VERIFIED, REJECTED, PENDING_REVIEW, NOT_UPLOADED
        private String rejectionReason;
        private Long uploadedByUserId;
        private String storageProvider;
        private String storageBucket;
        private String sha256Checksum;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class PitchDeckAuditLogResponse {
        private Long id;
        private Long documentId;
        private Long startupId;
        private Long actorUserId;
        private String actorName;
        private String actorEmail;
        private String actorRole;
        private String action;
        private String outcome;
        private String details;
        private LocalDateTime createdAt;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class PitchDeckUpdateRequest {
        @NotBlank(message = "Presentation title is required.")
        private String title;
        private String description;
        private Boolean isPrivate;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class DocumentCreateRequest {
        @NotBlank(message = "Document title is required")
        private String title;

        @NotBlank(message = "Document type is required")
        private String documentType;

        @NotBlank(message = "File path is required")
        private String filePath;

        private Long fileSize;
        private Boolean isPrivate;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class VerificationReviewRequest {
        @NotBlank(message = "Verification review status is required")
        private String status; // VERIFIED, REJECTED, RESUBMISSION_REQUIRED

        private String notes; // Reason or admin notes
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class Response {
        private Long id;
        private Long founderId;
        private String founderName;
        private String founderEmail;
        private Long categoryId;
        private String categoryName;
        private String name;
        private String slug;
        private String logoUrl;
        private String bannerUrl;
        private String shortDescription;
        private String fullDescription;
        private String industry;
        private String website;
        private Integer foundingYear;
        private String headquarters;
        private String state;
        private String city;
        private String pincode;
        private Integer teamSize;
        private String businessModel;
        private String targetMarket;

        // Verification & Statutory
        private String entityType;
        private String cinLlpin;
        private String companyPan;
        private LocalDate incorporationDate;
        private String registeredAddress;
        private String dpiitRecognitionNumber;
        private String dpiitCertificateUrl;
        private String incorporationCertificateUrl;
        private String verificationStatus;
        private String rejectionReason;
        private String reviewedBy;
        private LocalDateTime reviewedAt;

        private String fundingStage;
        private BigDecimal fundingAmountRequired;
        private String currentTraction;
        private BigDecimal valuation;
        private Boolean isVerified;
        private Boolean isFeatured;
        private Boolean isPublished;
        private String status;
        private LocalDateTime deactivatedAt;
        private LocalDateTime deletedAt;
        private Boolean matchesInterests;
        private Integer relevanceScore;
        private List<String> matchReasons;
        private List<DocumentInfo> documents;
        private LocalDateTime createdAt;
        private LocalDateTime updatedAt;
    }
}
