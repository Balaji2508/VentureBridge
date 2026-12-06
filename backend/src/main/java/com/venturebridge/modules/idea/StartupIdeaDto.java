package com.venturebridge.modules.idea;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public class StartupIdeaDto {

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class UpsertRequest {
        private Long startupId;

        // Section A: Basic Information
        @NotBlank(message = "Startup / Product name is required.")
        @Size(max = 200, message = "Startup name must be under 200 characters.")
        private String startupName;

        @Size(max = 300, message = "Tagline must be under 300 characters.")
        private String tagline;

        @Size(max = 120)
        private String industry;

        @Size(max = 120)
        private String category;

        @Size(max = 80)
        private String startupStage;

        @Size(max = 150)
        private String location;

        @Size(max = 500)
        private String websiteUrl;

        // Section B: Product or Startup Overview
        @Size(max = 4000)
        private String overview;
        @Size(max = 4000)
        private String ideaOrigin;
        @Size(max = 4000)
        private String problemSummary;
        @Size(max = 4000)
        private String motivation;
        @Size(max = 4000)
        private String uniqueValueProposition;
        @Size(max = 4000)
        private String mainInnovation;

        // Section C: Problem and Solution
        @Size(max = 4000)
        private String problemStatement;
        @Size(max = 4000)
        private String marketChallenges;
        @Size(max = 4000)
        private String proposedSolution;
        @Size(max = 4000)
        private String howItWorks;
        @Size(max = 4000)
        private String keyFeatures;
        @Size(max = 4000)
        private String userBenefits;

        // Section D: Target Market
        @Size(max = 4000)
        private String targetCustomers;
        @Size(max = 4000)
        private String targetAudience;
        @Size(max = 200)
        private String marketSegment;
        @Size(max = 200)
        private String geographicMarket;
        @Size(max = 4000)
        private String marketOpportunity;
        @Size(max = 4000)
        private String competitors;
        @Size(max = 4000)
        private String competitiveAdvantage;

        // Section E: Business Model
        @Size(max = 200)
        private String revenueModel;
        @Size(max = 4000)
        private String pricingStrategy;
        @Size(max = 4000)
        private String acquisitionStrategy;
        @Size(max = 4000)
        private String growthStrategy;
        @Size(max = 4000)
        private String currentTraction;

        // Section F: Progress and Future Vision
        @Size(max = 120)
        private String developmentStage;
        @Size(max = 4000)
        private String achievements;
        @Size(max = 4000)
        private String existingUsers;
        @Size(max = 4000)
        private String futureRoadmap;
        @Size(max = 4000)
        private String expansionPlans;
        @Size(max = 4000)
        private String longTermVision;

        // Section G: Founder Information
        @Size(max = 150)
        private String founderName;
        @Size(max = 150)
        private String founderRole;
        @Min(value = 1, message = "Team size must be at least 1.")
        private Integer teamSize;
        @Size(max = 4000)
        private String teamBackground;
        @Size(max = 4000)
        private String relevantExperience;

        // Section H: Investment Requirements (Optional, INR)
        private Boolean investmentRequired;
        @DecimalMin(value = "0.0", inclusive = true, message = "Expected investment amount must be 0 or greater.")
        private BigDecimal investmentAmount;
        @Size(max = 4000)
        private String fundUtilization;
        @Size(max = 150)
        private String preferredInvestorType;
        @Size(max = 80)
        private String fundingStage;

        // Optional save mode: true submits immediately, false keeps DRAFT
        private Boolean submitNow;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class ReviewRequest {
        @NotBlank(message = "Decision is required (APPROVED or REJECTED).")
        private String decision;

        @Size(max = 3000)
        private String feedback;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class InterestRequest {
        @Size(max = 2000)
        private String notes;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class Response {
        private Long id;
        private Long founderId;
        private Long startupId;
        private String startupVerificationStatus;

        // Section A
        private String startupName;
        private String tagline;
        private String industry;
        private String category;
        private String startupStage;
        private String location;
        private String websiteUrl;

        // Section B
        private String overview;
        private String ideaOrigin;
        private String problemSummary;
        private String motivation;
        private String uniqueValueProposition;
        private String mainInnovation;

        // Section C
        private String problemStatement;
        private String marketChallenges;
        private String proposedSolution;
        private String howItWorks;
        private String keyFeatures;
        private String userBenefits;

        // Section D
        private String targetCustomers;
        private String targetAudience;
        private String marketSegment;
        private String geographicMarket;
        private String marketOpportunity;
        private String competitors;
        private String competitiveAdvantage;

        // Section E
        private String revenueModel;
        private String pricingStrategy;
        private String acquisitionStrategy;
        private String growthStrategy;
        private String currentTraction;

        // Section F
        private String developmentStage;
        private String achievements;
        private String existingUsers;
        private String futureRoadmap;
        private String expansionPlans;
        private String longTermVision;

        // Section G
        private String founderName;
        private String founderRole;
        private Integer teamSize;
        private String teamBackground;
        private String relevantExperience;

        // Section H (Optional, INR)
        private Boolean investmentRequired;
        private BigDecimal investmentAmount;
        private String fundUtilization;
        private String preferredInvestorType;
        private String fundingStage;

        // Status & Review Metadata
        private IdeaSubmissionStatus submissionStatus;
        private String adminFeedback;
        private Long reviewedByUserId;
        private String reviewedByName;
        private LocalDateTime reviewedAt;
        private LocalDateTime submittedAt;
        private LocalDateTime createdAt;
        private LocalDateTime updatedAt;

        // Engagement
        private Long interestCount;
        private Boolean hasExpressedInterest;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class CustomerResponse {
        private Long id;
        private Long founderId;
        private Long startupId;
        private String startupVerificationStatus;

        private String startupName;
        private String tagline;
        private String industry;
        private String category;
        private String startupStage;
        private String location;
        private String websiteUrl;

        private String overview;
        private String ideaOrigin;
        private String problemSummary;
        private String uniqueValueProposition;
        private String mainInnovation;

        private String problemStatement;
        private String proposedSolution;
        private String howItWorks;
        private String keyFeatures;
        private String userBenefits;

        private String targetCustomers;
        private String targetAudience;
        private String marketSegment;
        private String geographicMarket;

        private String revenueModel;
        private String developmentStage;
        private String achievements;
        private String existingUsers;

        private String founderName;
        private String founderRole;
        private Integer teamSize;

        private LocalDateTime submittedAt;
        private LocalDateTime updatedAt;
    }
}
