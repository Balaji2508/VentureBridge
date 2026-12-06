package com.venturebridge.modules.idea;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.venturebridge.common.DateAudit;
import com.venturebridge.modules.startup.Startup;
import com.venturebridge.modules.user.User;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "startup_ideas")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
public class StartupIdea extends DateAudit {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "founder_id", nullable = false)
    private User founder;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "startup_id")
    private Startup startup;

    // Section A: Basic Information
    @Column(name = "startup_name", nullable = false, length = 200)
    private String startupName;

    @Column(length = 300)
    private String tagline;

    @Column(length = 120)
    private String industry;

    @Column(length = 120)
    private String category;

    @Column(name = "startup_stage", length = 80)
    private String startupStage;

    @Column(length = 150)
    private String location;

    @Column(name = "website_url", length = 500)
    private String websiteUrl;

    // Section B: Product or Startup Overview
    @Column(columnDefinition = "TEXT")
    private String overview;

    @Column(name = "idea_origin", columnDefinition = "TEXT")
    private String ideaOrigin;

    @Column(name = "problem_summary", columnDefinition = "TEXT")
    private String problemSummary;

    @Column(columnDefinition = "TEXT")
    private String motivation;

    @Column(name = "unique_value_proposition", columnDefinition = "TEXT")
    private String uniqueValueProposition;

    @Column(name = "main_innovation", columnDefinition = "TEXT")
    private String mainInnovation;

    // Section C: Problem and Solution
    @Column(name = "problem_statement", columnDefinition = "TEXT")
    private String problemStatement;

    @Column(name = "market_challenges", columnDefinition = "TEXT")
    private String marketChallenges;

    @Column(name = "proposed_solution", columnDefinition = "TEXT")
    private String proposedSolution;

    @Column(name = "how_it_works", columnDefinition = "TEXT")
    private String howItWorks;

    @Column(name = "key_features", columnDefinition = "TEXT")
    private String keyFeatures;

    @Column(name = "user_benefits", columnDefinition = "TEXT")
    private String userBenefits;

    // Section D: Target Market
    @Column(name = "target_customers", columnDefinition = "TEXT")
    private String targetCustomers;

    @Column(name = "target_audience", columnDefinition = "TEXT")
    private String targetAudience;

    @Column(name = "market_segment", length = 200)
    private String marketSegment;

    @Column(name = "geographic_market", length = 200)
    private String geographicMarket;

    @Column(name = "market_opportunity", columnDefinition = "TEXT")
    private String marketOpportunity;

    @Column(columnDefinition = "TEXT")
    private String competitors;

    @Column(name = "competitive_advantage", columnDefinition = "TEXT")
    private String competitiveAdvantage;

    // Section E: Business Model
    @Column(name = "revenue_model", length = 200)
    private String revenueModel;

    @Column(name = "pricing_strategy", columnDefinition = "TEXT")
    private String pricingStrategy;

    @Column(name = "acquisition_strategy", columnDefinition = "TEXT")
    private String acquisitionStrategy;

    @Column(name = "growth_strategy", columnDefinition = "TEXT")
    private String growthStrategy;

    @Column(name = "current_traction", columnDefinition = "TEXT")
    private String currentTraction;

    // Section F: Progress and Future Vision
    @Column(name = "development_stage", length = 120)
    private String developmentStage;

    @Column(columnDefinition = "TEXT")
    private String achievements;

    @Column(name = "existing_users", columnDefinition = "TEXT")
    private String existingUsers;

    @Column(name = "future_roadmap", columnDefinition = "TEXT")
    private String futureRoadmap;

    @Column(name = "expansion_plans", columnDefinition = "TEXT")
    private String expansionPlans;

    @Column(name = "long_term_vision", columnDefinition = "TEXT")
    private String longTermVision;

    // Section G: Founder Information
    @Column(name = "founder_name", length = 150)
    private String founderName;

    @Column(name = "founder_role", length = 150)
    private String founderRole;

    @Builder.Default
    @Column(name = "team_size")
    private Integer teamSize = 1;

    @Column(name = "team_background", columnDefinition = "TEXT")
    private String teamBackground;

    @Column(name = "relevant_experience", columnDefinition = "TEXT")
    private String relevantExperience;

    // Section H: Investment Requirements (Optional, INR)
    @Builder.Default
    @Column(name = "investment_required")
    private Boolean investmentRequired = false;

    @Column(name = "investment_amount", precision = 15, scale = 2)
    private BigDecimal investmentAmount;

    @Column(name = "fund_utilization", columnDefinition = "TEXT")
    private String fundUtilization;

    @Column(name = "preferred_investor_type", length = 150)
    private String preferredInvestorType;

    @Column(name = "funding_stage", length = 80)
    private String fundingStage;

    // Workflow & Review Status
    @Builder.Default
    @Enumerated(EnumType.STRING)
    @Column(name = "submission_status", nullable = false, length = 40)
    private IdeaSubmissionStatus submissionStatus = IdeaSubmissionStatus.DRAFT;

    @Column(name = "admin_feedback", columnDefinition = "TEXT")
    private String adminFeedback;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "reviewed_by")
    private User reviewedBy;

    @Column(name = "reviewed_at")
    private LocalDateTime reviewedAt;

    @Column(name = "submitted_at")
    private LocalDateTime submittedAt;
}
