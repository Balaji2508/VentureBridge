package com.venturebridge.modules.startup;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.venturebridge.common.DateAudit;
import com.venturebridge.modules.user.User;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "startups")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
public class Startup extends DateAudit {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "founder_id", nullable = false)
    @JsonIgnoreProperties({"hibernateLazyInitializer", "handler", "password", "roles"})
    private User founder;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "category_id")
    private Category category;

    @Column(nullable = false, length = 200)
    private String name;

    @Column(nullable = false, unique = true, length = 220)
    private String slug;

    @Column(name = "logo_url", length = 500)
    private String logoUrl;

    @Column(name = "banner_url", length = 500)
    private String bannerUrl;

    @Column(name = "short_description", nullable = false, length = 500)
    private String shortDescription;

    @Column(name = "full_description", columnDefinition = "TEXT")
    private String fullDescription;

    @Column(nullable = false, length = 100)
    private String industry;

    private String website;

    @Column(name = "founding_year")
    private Integer foundingYear;

    private String headquarters;

    @Column(length = 100)
    private String state;

    @Column(length = 100)
    private String city;

    @Column(length = 10)
    private String pincode;

    @Builder.Default
    @Column(name = "team_size")
    private Integer teamSize = 1;

    @Column(name = "business_model", length = 100)
    private String businessModel; // e.g. "B2B SaaS", "Marketplace", "D2C"

    @Column(name = "entity_type", length = 100)
    private String entityType; // e.g. "Private Limited Company", "LLP", "Registered Partnership Firm", "Cooperative Society", "Other"

    @Column(name = "cin_llpin", length = 50)
    private String cinLlpin;

    @Column(name = "company_pan", length = 20)
    private String companyPan;

    @Column(name = "incorporation_date")
    private LocalDate incorporationDate;

    @Column(name = "registered_address", columnDefinition = "TEXT")
    private String registeredAddress;

    @Column(name = "dpiit_recognition_number", length = 50)
    private String dpiitRecognitionNumber;

    @Column(name = "dpiit_certificate_url", length = 500)
    private String dpiitCertificateUrl;

    @Column(name = "incorporation_certificate_url", length = 500)
    private String incorporationCertificateUrl;

    @Column(name = "target_market", length = 200)
    private String targetMarket;

    @Builder.Default
    @Column(name = "funding_stage", length = 50, nullable = false)
    private String fundingStage = "Seed";

    @Builder.Default
    @Column(name = "funding_amount_required", precision = 15, scale = 2)
    private BigDecimal fundingAmountRequired = BigDecimal.ZERO;

    @Column(name = "current_traction")
    private String currentTraction;

    @Builder.Default
    @Column(precision = 15, scale = 2)
    private BigDecimal valuation = BigDecimal.ZERO;

    @Builder.Default
    @Column(name = "is_verified")
    private Boolean isVerified = false;

    @Builder.Default
    @Column(name = "verification_status", length = 50, nullable = false)
    private String verificationStatus = "NOT_SUBMITTED"; // NOT_SUBMITTED, PENDING, UNDER_REVIEW, VERIFIED, REJECTED, RESUBMISSION_REQUIRED

    @Column(name = "rejection_reason", columnDefinition = "TEXT")
    private String rejectionReason;

    @Column(name = "reviewed_by", length = 100)
    private String reviewedBy;

    @Column(name = "reviewed_at")
    private LocalDateTime reviewedAt;

    @Builder.Default
    @Column(name = "is_featured")
    private Boolean isFeatured = false;

    @Builder.Default
    @Column(name = "is_published")
    private Boolean isPublished = true;

    @Builder.Default
    @Column(length = 30)
    private String status = "ACTIVE"; // ACTIVE, INACTIVE, DELETED

    @Column(name = "deactivated_at")
    private LocalDateTime deactivatedAt;

    @Column(name = "deleted_at")
    private LocalDateTime deletedAt;
}
