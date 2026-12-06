package com.venturebridge.modules.idea;

import com.venturebridge.common.BadRequestException;
import com.venturebridge.common.ResourceNotFoundException;
import com.venturebridge.modules.notification.NotificationService;
import com.venturebridge.modules.startup.Startup;
import com.venturebridge.modules.startup.StartupRepository;
import com.venturebridge.modules.user.User;
import com.venturebridge.modules.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class StartupIdeaService {

    private final StartupIdeaRepository ideaRepository;
    private final StartupIdeaInterestRepository interestRepository;
    private final UserRepository userRepository;
    private final StartupRepository startupRepository;
    private final NotificationService notificationService;

    @Transactional(readOnly = true)
    public List<StartupIdeaDto.Response> getFounderIdeas(Long founderId) {
        return ideaRepository.findByFounderIdOrderByUpdatedAtDesc(founderId).stream()
                .map(idea -> mapToResponse(idea, founderId, true))
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public StartupIdeaDto.Response getFounderIdeaById(Long founderId, Long ideaId) {
        StartupIdea idea = getOwnedIdea(founderId, ideaId);
        return mapToResponse(idea, founderId, true);
    }

    @Transactional
    public StartupIdeaDto.Response createIdea(Long founderId, StartupIdeaDto.UpsertRequest request) {
        User founder = userRepository.findById(founderId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", founderId));

        StartupIdea idea = new StartupIdea();
        idea.setFounder(founder);
        applyUpsertFields(idea, founder, request);

        if (Boolean.TRUE.equals(request.getSubmitNow())) {
            validateReadyForSubmission(idea);
            idea.setSubmissionStatus(IdeaSubmissionStatus.SUBMITTED);
            idea.setSubmittedAt(LocalDateTime.now());
        } else {
            idea.setSubmissionStatus(IdeaSubmissionStatus.DRAFT);
        }

        idea = ideaRepository.save(idea);
        if (idea.getSubmissionStatus() == IdeaSubmissionStatus.SUBMITTED) {
            notifyAdminsOfSubmission(idea, founder);
        }
        return mapToResponse(idea, founderId, true);
    }

    @Transactional
    public StartupIdeaDto.Response updateIdea(Long founderId, Long ideaId, StartupIdeaDto.UpsertRequest request) {
        StartupIdea idea = getOwnedIdea(founderId, ideaId);
        if (idea.getSubmissionStatus() == IdeaSubmissionStatus.APPROVED) {
            throw new BadRequestException("Approved startup ideas cannot be edited directly. Create a new version or contact Admin.");
        }
        User founder = idea.getFounder();
        applyUpsertFields(idea, founder, request);

        if (Boolean.TRUE.equals(request.getSubmitNow())) {
            validateReadyForSubmission(idea);
            idea.setSubmissionStatus(IdeaSubmissionStatus.SUBMITTED);
            idea.setSubmittedAt(LocalDateTime.now());
            idea.setAdminFeedback(null);
        } else if (idea.getSubmissionStatus() == IdeaSubmissionStatus.REJECTED) {
            idea.setSubmissionStatus(IdeaSubmissionStatus.DRAFT);
        }

        idea = ideaRepository.save(idea);
        if (idea.getSubmissionStatus() == IdeaSubmissionStatus.SUBMITTED) {
            notifyAdminsOfSubmission(idea, founder);
        }
        return mapToResponse(idea, founderId, true);
    }

    @Transactional
    public StartupIdeaDto.Response submitIdea(Long founderId, Long ideaId) {
        StartupIdea idea = getOwnedIdea(founderId, ideaId);
        if (idea.getSubmissionStatus() == IdeaSubmissionStatus.APPROVED) {
            throw new BadRequestException("This startup idea is already approved.");
        }
        validateReadyForSubmission(idea);
        idea.setSubmissionStatus(IdeaSubmissionStatus.SUBMITTED);
        idea.setSubmittedAt(LocalDateTime.now());
        idea.setAdminFeedback(null);
        idea = ideaRepository.save(idea);

        notifyAdminsOfSubmission(idea, idea.getFounder());
        return mapToResponse(idea, founderId, true);
    }

    @Transactional
    public void deleteIdea(Long founderId, Long ideaId) {
        StartupIdea idea = getOwnedIdea(founderId, ideaId);
        if (idea.getSubmissionStatus() != IdeaSubmissionStatus.DRAFT && idea.getSubmissionStatus() != IdeaSubmissionStatus.REJECTED) {
            throw new BadRequestException("Only DRAFT or REJECTED startup ideas can be deleted.");
        }
        ideaRepository.delete(idea);
    }

    // Investor Discovery (Approved Only)
    @Transactional(readOnly = true)
    public List<StartupIdeaDto.Response> getApprovedIdeasForInvestor(
            Long investorId, String search, String industry, String stage, String location) {
        return findFilteredApprovedIdeas(search, industry, stage, location).stream()
                .map(idea -> mapToResponse(idea, investorId, false))
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public StartupIdeaDto.Response getApprovedIdeaDetailForInvestor(Long investorId, Long ideaId) {
        StartupIdea idea = ideaRepository.findById(ideaId)
                .orElseThrow(() -> new ResourceNotFoundException("StartupIdea", "id", ideaId));
        if (idea.getSubmissionStatus() != IdeaSubmissionStatus.APPROVED) {
            throw new AccessDeniedException("Only approved startup ideas are visible in the investor deal room.");
        }
        return mapToResponse(idea, investorId, false);
    }

    @Transactional
    public StartupIdeaDto.Response expressInvestorInterest(Long investorId, Long ideaId, StartupIdeaDto.InterestRequest request) {
        StartupIdea idea = ideaRepository.findById(ideaId)
                .orElseThrow(() -> new ResourceNotFoundException("StartupIdea", "id", ideaId));
        if (idea.getSubmissionStatus() != IdeaSubmissionStatus.APPROVED) {
            throw new BadRequestException("Interest can only be expressed for approved startup ideas.");
        }
        if (idea.getFounder().getId().equals(investorId)) {
            throw new BadRequestException("You cannot express investor interest in your own submission.");
        }

        User investor = userRepository.findById(investorId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", investorId));

        StartupIdeaInterest interest = interestRepository.findByIdeaIdAndInvestorId(ideaId, investorId)
                .orElseGet(() -> StartupIdeaInterest.builder().idea(idea).investor(investor).build());
        interest.setNotes(request != null ? trimOrNull(request.getNotes()) : null);
        interestRepository.save(interest);

        try {
            notificationService.createNotification(
                    idea.getFounder(),
                    "Investor Interest in " + idea.getStartupName(),
                    investor.getFullName() + " expressed interest in your startup idea \"" + idea.getStartupName() + "\".",
                    "STARTUP_IDEA_INTEREST",
                    "/founder/ideas-meetings"
            );
        } catch (Exception ignored) {
        }

        return mapToResponse(idea, investorId, false);
    }

    // Customer Discovery (Approved Only — no internal fundraising financials exposed)
    @Transactional(readOnly = true)
    public List<StartupIdeaDto.CustomerResponse> getApprovedIdeasForCustomer(
            String search, String industry, String stage, String location) {
        return findFilteredApprovedIdeas(search, industry, stage, location).stream()
                .map(this::mapToCustomerResponse)
                .collect(Collectors.toList());
    }

    private List<StartupIdea> findFilteredApprovedIdeas(String search, String industry, String stage, String location) {
        String searchQ = lowerOrNull(search);
        String industryQ = lowerOrNull(industry);
        String stageQ = lowerOrNull(stage);
        String locationQ = lowerOrNull(location);

        return ideaRepository.findBySubmissionStatusOrderBySubmittedAtDescCreatedAtDesc(IdeaSubmissionStatus.APPROVED)
                .stream()
                .filter(idea -> {
                    if (searchQ != null) {
                        boolean matches = containsIgnoreCase(idea.getStartupName(), searchQ)
                                || containsIgnoreCase(idea.getTagline(), searchQ)
                                || containsIgnoreCase(idea.getOverview(), searchQ);
                        if (!matches) return false;
                    }
                    if (industryQ != null && !containsIgnoreCase(idea.getIndustry(), industryQ)) {
                        return false;
                    }
                    if (stageQ != null && !containsIgnoreCase(idea.getStartupStage(), stageQ)) {
                        return false;
                    }
                    if (locationQ != null && !containsIgnoreCase(idea.getLocation(), locationQ)) {
                        return false;
                    }
                    return true;
                })
                .collect(Collectors.toList());
    }

    private String lowerOrNull(String val) {
        String trimmed = trimOrNull(val);
        return trimmed != null ? trimmed.toLowerCase() : null;
    }

    private boolean containsIgnoreCase(String source, String needleLower) {
        return source != null && source.toLowerCase().contains(needleLower);
    }

    @Transactional(readOnly = true)
    public StartupIdeaDto.CustomerResponse getApprovedIdeaDetailForCustomer(Long ideaId) {
        StartupIdea idea = ideaRepository.findById(ideaId)
                .orElseThrow(() -> new ResourceNotFoundException("StartupIdea", "id", ideaId));
        if (idea.getSubmissionStatus() != IdeaSubmissionStatus.APPROVED) {
            throw new ResourceNotFoundException("StartupIdea", "id", ideaId);
        }
        return mapToCustomerResponse(idea);
    }

    // Admin Review Workflow
    @Transactional(readOnly = true)
    public List<StartupIdeaDto.Response> getAdminIdeas(String statusFilter) {
        List<StartupIdea> list;
        if (statusFilter == null || statusFilter.isBlank() || "ALL".equalsIgnoreCase(statusFilter)) {
            list = ideaRepository.findAllByOrderByUpdatedAtDesc();
        } else {
            IdeaSubmissionStatus status;
            try {
                status = IdeaSubmissionStatus.valueOf(statusFilter.trim().toUpperCase());
            } catch (IllegalArgumentException ex) {
                throw new BadRequestException("Invalid startup idea status filter: " + statusFilter);
            }
            list = ideaRepository.findBySubmissionStatusOrderBySubmittedAtDescCreatedAtDesc(status);
        }
        return list.stream()
                .map(idea -> mapToResponse(idea, null, true))
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public StartupIdeaDto.Response getAdminIdeaDetail(Long ideaId) {
        StartupIdea idea = ideaRepository.findById(ideaId)
                .orElseThrow(() -> new ResourceNotFoundException("StartupIdea", "id", ideaId));
        return mapToResponse(idea, null, true);
    }

    @Transactional
    public StartupIdeaDto.Response reviewIdea(Long adminId, Long ideaId, StartupIdeaDto.ReviewRequest request) {
        StartupIdea idea = ideaRepository.findById(ideaId)
                .orElseThrow(() -> new ResourceNotFoundException("StartupIdea", "id", ideaId));
        User admin = userRepository.findById(adminId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", adminId));

        IdeaSubmissionStatus decision;
        try {
            decision = IdeaSubmissionStatus.valueOf(request.getDecision().trim().toUpperCase());
        } catch (IllegalArgumentException ex) {
            throw new BadRequestException("Decision must be APPROVED or REJECTED.");
        }

        if (decision != IdeaSubmissionStatus.APPROVED && decision != IdeaSubmissionStatus.REJECTED) {
            throw new BadRequestException("Decision must be APPROVED or REJECTED.");
        }

        String feedback = trimOrNull(request.getFeedback());
        if (decision == IdeaSubmissionStatus.REJECTED && feedback == null) {
            throw new BadRequestException("Please provide a rejection reason so the founder can revise the submission.");
        }

        idea.setSubmissionStatus(decision);
        idea.setAdminFeedback(feedback);
        idea.setReviewedBy(admin);
        idea.setReviewedAt(LocalDateTime.now());
        idea = ideaRepository.save(idea);

        try {
            String title = decision == IdeaSubmissionStatus.APPROVED
                    ? "Startup Idea Approved: " + idea.getStartupName()
                    : "Startup Idea Needs Revision: " + idea.getStartupName();
            String msg = decision == IdeaSubmissionStatus.APPROVED
                    ? "Your startup idea \"" + idea.getStartupName() + "\" is now approved and visible for investor and customer discovery."
                    : "Admin reviewed \"" + idea.getStartupName() + "\": " + feedback;
            notificationService.createNotification(
                    idea.getFounder(),
                    title,
                    msg,
                    "STARTUP_IDEA_REVIEW",
                    "/founder/ideas-meetings"
            );
        } catch (Exception ignored) {
        }

        return mapToResponse(idea, adminId, true);
    }

    private StartupIdea getOwnedIdea(Long founderId, Long ideaId) {
        StartupIdea idea = ideaRepository.findById(ideaId)
                .orElseThrow(() -> new ResourceNotFoundException("StartupIdea", "id", ideaId));
        if (!idea.getFounder().getId().equals(founderId)) {
            throw new AccessDeniedException("You do not have permission to access this startup idea.");
        }
        return idea;
    }

    private void applyUpsertFields(StartupIdea idea, User founder, StartupIdeaDto.UpsertRequest req) {
        if (req.getStartupId() != null) {
            Startup linked = startupRepository.findById(req.getStartupId())
                    .orElseThrow(() -> new ResourceNotFoundException("Startup", "id", req.getStartupId()));
            if (!linked.getFounder().getId().equals(founder.getId())) {
                throw new AccessDeniedException("Selected startup does not belong to you.");
            }
            idea.setStartup(linked);
        } else if (req.getStartupId() == null) {
            idea.setStartup(null);
        }

        idea.setStartupName(req.getStartupName().trim());
        idea.setTagline(trimOrNull(req.getTagline()));
        idea.setIndustry(trimOrNull(req.getIndustry()));
        idea.setCategory(trimOrNull(req.getCategory()));
        idea.setStartupStage(trimOrNull(req.getStartupStage()));
        idea.setLocation(trimOrNull(req.getLocation()));
        idea.setWebsiteUrl(trimOrNull(req.getWebsiteUrl()));

        idea.setOverview(trimOrNull(req.getOverview()));
        idea.setIdeaOrigin(trimOrNull(req.getIdeaOrigin()));
        idea.setProblemSummary(trimOrNull(req.getProblemSummary()));
        idea.setMotivation(trimOrNull(req.getMotivation()));
        idea.setUniqueValueProposition(trimOrNull(req.getUniqueValueProposition()));
        idea.setMainInnovation(trimOrNull(req.getMainInnovation()));

        idea.setProblemStatement(trimOrNull(req.getProblemStatement()));
        idea.setMarketChallenges(trimOrNull(req.getMarketChallenges()));
        idea.setProposedSolution(trimOrNull(req.getProposedSolution()));
        idea.setHowItWorks(trimOrNull(req.getHowItWorks()));
        idea.setKeyFeatures(trimOrNull(req.getKeyFeatures()));
        idea.setUserBenefits(trimOrNull(req.getUserBenefits()));

        idea.setTargetCustomers(trimOrNull(req.getTargetCustomers()));
        idea.setTargetAudience(trimOrNull(req.getTargetAudience()));
        idea.setMarketSegment(trimOrNull(req.getMarketSegment()));
        idea.setGeographicMarket(trimOrNull(req.getGeographicMarket()));
        idea.setMarketOpportunity(trimOrNull(req.getMarketOpportunity()));
        idea.setCompetitors(trimOrNull(req.getCompetitors()));
        idea.setCompetitiveAdvantage(trimOrNull(req.getCompetitiveAdvantage()));

        idea.setRevenueModel(trimOrNull(req.getRevenueModel()));
        idea.setPricingStrategy(trimOrNull(req.getPricingStrategy()));
        idea.setAcquisitionStrategy(trimOrNull(req.getAcquisitionStrategy()));
        idea.setGrowthStrategy(trimOrNull(req.getGrowthStrategy()));
        idea.setCurrentTraction(trimOrNull(req.getCurrentTraction()));

        idea.setDevelopmentStage(trimOrNull(req.getDevelopmentStage()));
        idea.setAchievements(trimOrNull(req.getAchievements()));
        idea.setExistingUsers(trimOrNull(req.getExistingUsers()));
        idea.setFutureRoadmap(trimOrNull(req.getFutureRoadmap()));
        idea.setExpansionPlans(trimOrNull(req.getExpansionPlans()));
        idea.setLongTermVision(trimOrNull(req.getLongTermVision()));

        idea.setFounderName(trimOrNull(req.getFounderName()) != null ? req.getFounderName().trim() : founder.getFullName());
        idea.setFounderRole(trimOrNull(req.getFounderRole()));
        idea.setTeamSize(req.getTeamSize() != null && req.getTeamSize() > 0 ? req.getTeamSize() : 1);
        idea.setTeamBackground(trimOrNull(req.getTeamBackground()));
        idea.setRelevantExperience(trimOrNull(req.getRelevantExperience()));

        boolean seekingInvestment = Boolean.TRUE.equals(req.getInvestmentRequired());
        idea.setInvestmentRequired(seekingInvestment);
        idea.setInvestmentAmount(seekingInvestment ? req.getInvestmentAmount() : null);
        idea.setFundUtilization(seekingInvestment ? trimOrNull(req.getFundUtilization()) : null);
        idea.setPreferredInvestorType(seekingInvestment ? trimOrNull(req.getPreferredInvestorType()) : null);
        idea.setFundingStage(seekingInvestment ? trimOrNull(req.getFundingStage()) : null);
    }

    private void validateReadyForSubmission(StartupIdea idea) {
        if (trimOrNull(idea.getStartupName()) == null) {
            throw new BadRequestException("Startup / Product Name is required before submitting.");
        }
        if (trimOrNull(idea.getTagline()) == null) {
            throw new BadRequestException("Short tagline is required before submitting.");
        }
        if (trimOrNull(idea.getIndustry()) == null || trimOrNull(idea.getStartupStage()) == null || trimOrNull(idea.getLocation()) == null) {
            throw new BadRequestException("Industry, startup stage, and location are required before submitting.");
        }
        if (trimOrNull(idea.getOverview()) == null || trimOrNull(idea.getProblemStatement()) == null || trimOrNull(idea.getProposedSolution()) == null) {
            throw new BadRequestException("Product overview, problem statement, and proposed solution are required before submitting.");
        }
        if (trimOrNull(idea.getTargetCustomers()) == null || trimOrNull(idea.getRevenueModel()) == null) {
            throw new BadRequestException("Target customers and revenue model are required before submitting.");
        }
    }

    private void notifyAdminsOfSubmission(StartupIdea idea, User founder) {
        try {
            notificationService.notifyAdmins(
                    "New Startup Idea Submitted: " + idea.getStartupName(),
                    founder.getFullName() + " submitted \"" + idea.getStartupName() + "\" for review.",
                    "STARTUP_IDEA_SUBMITTED",
                    "/admin/ideas"
            );
        } catch (Exception ignored) {
        }
    }

    private StartupIdeaDto.Response mapToResponse(StartupIdea idea, Long viewerUserId, boolean includeAdminFeedback) {
        long interestCount = interestRepository.countByIdeaId(idea.getId());
        boolean hasExpressedInterest = viewerUserId != null && interestRepository.existsByIdeaIdAndInvestorId(idea.getId(), viewerUserId);

        return StartupIdeaDto.Response.builder()
                .id(idea.getId())
                .founderId(idea.getFounder().getId())
                .startupId(idea.getStartup() != null ? idea.getStartup().getId() : null)
                .startupVerificationStatus(idea.getStartup() != null ? idea.getStartup().getVerificationStatus() : null)
                .startupName(idea.getStartupName())
                .tagline(idea.getTagline())
                .industry(idea.getIndustry())
                .category(idea.getCategory())
                .startupStage(idea.getStartupStage())
                .location(idea.getLocation())
                .websiteUrl(idea.getWebsiteUrl())
                .overview(idea.getOverview())
                .ideaOrigin(idea.getIdeaOrigin())
                .problemSummary(idea.getProblemSummary())
                .motivation(idea.getMotivation())
                .uniqueValueProposition(idea.getUniqueValueProposition())
                .mainInnovation(idea.getMainInnovation())
                .problemStatement(idea.getProblemStatement())
                .marketChallenges(idea.getMarketChallenges())
                .proposedSolution(idea.getProposedSolution())
                .howItWorks(idea.getHowItWorks())
                .keyFeatures(idea.getKeyFeatures())
                .userBenefits(idea.getUserBenefits())
                .targetCustomers(idea.getTargetCustomers())
                .targetAudience(idea.getTargetAudience())
                .marketSegment(idea.getMarketSegment())
                .geographicMarket(idea.getGeographicMarket())
                .marketOpportunity(idea.getMarketOpportunity())
                .competitors(idea.getCompetitors())
                .competitiveAdvantage(idea.getCompetitiveAdvantage())
                .revenueModel(idea.getRevenueModel())
                .pricingStrategy(idea.getPricingStrategy())
                .acquisitionStrategy(idea.getAcquisitionStrategy())
                .growthStrategy(idea.getGrowthStrategy())
                .currentTraction(idea.getCurrentTraction())
                .developmentStage(idea.getDevelopmentStage())
                .achievements(idea.getAchievements())
                .existingUsers(idea.getExistingUsers())
                .futureRoadmap(idea.getFutureRoadmap())
                .expansionPlans(idea.getExpansionPlans())
                .longTermVision(idea.getLongTermVision())
                .founderName(idea.getFounderName())
                .founderRole(idea.getFounderRole())
                .teamSize(idea.getTeamSize())
                .teamBackground(idea.getTeamBackground())
                .relevantExperience(idea.getRelevantExperience())
                .investmentRequired(idea.getInvestmentRequired())
                .investmentAmount(idea.getInvestmentAmount())
                .fundUtilization(idea.getFundUtilization())
                .preferredInvestorType(idea.getPreferredInvestorType())
                .fundingStage(idea.getFundingStage())
                .submissionStatus(idea.getSubmissionStatus())
                .adminFeedback(includeAdminFeedback ? idea.getAdminFeedback() : null)
                .reviewedByUserId(includeAdminFeedback && idea.getReviewedBy() != null ? idea.getReviewedBy().getId() : null)
                .reviewedByName(includeAdminFeedback && idea.getReviewedBy() != null ? idea.getReviewedBy().getFullName() : null)
                .reviewedAt(idea.getReviewedAt())
                .submittedAt(idea.getSubmittedAt())
                .createdAt(idea.getCreatedAt())
                .updatedAt(idea.getUpdatedAt())
                .interestCount(interestCount)
                .hasExpressedInterest(hasExpressedInterest)
                .build();
    }

    private StartupIdeaDto.CustomerResponse mapToCustomerResponse(StartupIdea idea) {
        return StartupIdeaDto.CustomerResponse.builder()
                .id(idea.getId())
                .founderId(idea.getFounder().getId())
                .startupId(idea.getStartup() != null ? idea.getStartup().getId() : null)
                .startupVerificationStatus(idea.getStartup() != null ? idea.getStartup().getVerificationStatus() : null)
                .startupName(idea.getStartupName())
                .tagline(idea.getTagline())
                .industry(idea.getIndustry())
                .category(idea.getCategory())
                .startupStage(idea.getStartupStage())
                .location(idea.getLocation())
                .websiteUrl(idea.getWebsiteUrl())
                .overview(idea.getOverview())
                .ideaOrigin(idea.getIdeaOrigin())
                .problemSummary(idea.getProblemSummary())
                .uniqueValueProposition(idea.getUniqueValueProposition())
                .mainInnovation(idea.getMainInnovation())
                .problemStatement(idea.getProblemStatement())
                .proposedSolution(idea.getProposedSolution())
                .howItWorks(idea.getHowItWorks())
                .keyFeatures(idea.getKeyFeatures())
                .userBenefits(idea.getUserBenefits())
                .targetCustomers(idea.getTargetCustomers())
                .targetAudience(idea.getTargetAudience())
                .marketSegment(idea.getMarketSegment())
                .geographicMarket(idea.getGeographicMarket())
                .revenueModel(idea.getRevenueModel())
                .developmentStage(idea.getDevelopmentStage())
                .achievements(idea.getAchievements())
                .existingUsers(idea.getExistingUsers())
                .founderName(idea.getFounderName())
                .founderRole(idea.getFounderRole())
                .teamSize(idea.getTeamSize())
                .submittedAt(idea.getSubmittedAt())
                .updatedAt(idea.getUpdatedAt())
                .build();
    }

    private String trimOrNull(String val) {
        if (val == null) return null;
        String trimmed = val.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
