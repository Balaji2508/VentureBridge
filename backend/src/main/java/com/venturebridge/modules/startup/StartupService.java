package com.venturebridge.modules.startup;

import com.venturebridge.common.BadRequestException;
import com.venturebridge.common.PagedResponse;
import com.venturebridge.common.ResourceNotFoundException;
import com.venturebridge.modules.appointment.AppointmentRepository;
import com.venturebridge.modules.appointment.AppointmentStatus;
import com.venturebridge.modules.investor.InvestorProfile;
import com.venturebridge.modules.investor.InvestorProfileRepository;
import com.venturebridge.modules.notification.NotificationService;
import com.venturebridge.modules.payment.PaymentTransactionRepository;
import com.venturebridge.modules.pitch.PitchRequestRepository;
import com.venturebridge.modules.pitch.PitchRequestStatus;
import com.venturebridge.modules.subscription.Subscription;
import com.venturebridge.modules.subscription.SubscriptionRepository;
import com.venturebridge.modules.user.User;
import com.venturebridge.modules.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.text.Normalizer;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class StartupService {

    private final StartupRepository startupRepository;
    private final CategoryRepository categoryRepository;
    private final UserRepository userRepository;
    private final SavedStartupRepository savedStartupRepository;
    private final SubscriptionRepository subscriptionRepository;
    private final StartupVerificationHistoryRepository verificationHistoryRepository;
    private final StartupDocumentRepository startupDocumentRepository;
    private final InvestorProfileRepository investorProfileRepository;
    private final PitchRequestRepository pitchRequestRepository;
    private final AppointmentRepository appointmentRepository;
    private final PaymentTransactionRepository paymentTransactionRepository;
    private final NotificationService notificationService;
    private final PitchDeckStorageService pitchDeckStorageService;
    private final PitchDeckAuditService pitchDeckAuditService;
    private final PitchDeckAccessLogRepository pitchDeckAccessLogRepository;

    @Value("${app.upload.dir:./uploads}")
    private String uploadDir;

    private static final long MAX_PITCH_DECK_BYTES = 20L * 1024L * 1024L; // 20 MB

    private static final Pattern NONLATIN = Pattern.compile("[^\\w-]");
    private static final Pattern WHITESPACE = Pattern.compile("[\\s]");

    public static String toSlug(String input) {
        String nowhitespace = WHITESPACE.matcher(input).replaceAll("-");
        String normalized = Normalizer.normalize(nowhitespace, Normalizer.Form.NFD);
        String slug = NONLATIN.matcher(normalized).replaceAll("");
        return slug.toLowerCase(Locale.ENGLISH);
    }

    @Transactional
    public StartupDto.Response createStartup(Long founderId, StartupDto.CreateRequest request) {
        User founder = userRepository.findById(founderId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", founderId));

        // Check subscription limits for founder (first startup allowed before plan purchase; additional startups follow highest active plan limit)
        long existingCount = startupRepository.countByFounderIdAndStatusNot(founderId, "DELETED");
        int maxAllowed = subscriptionRepository.findByUserIdOrderByIdDesc(founderId).stream()
                .filter(s -> "ACTIVE".equalsIgnoreCase(s.getStatus()) && s.getPlan() != null)
                .mapToInt(s -> s.getPlan().getMaxStartups() != null ? s.getPlan().getMaxStartups() : 1)
                .max()
                .orElse(1);

        if (existingCount >= maxAllowed) {
            throw new BadRequestException(String.format(
                    "You have reached your subscription limit of %d startup(s). Please upgrade your plan to list more ventures.",
                    maxAllowed
            ));
        }

        // Validate CIN/PAN uniqueness if provided
        if (request.getCinLlpin() != null && !request.getCinLlpin().isBlank()) {
            String cin = request.getCinLlpin().trim().toUpperCase();
            if (startupRepository.existsByCinLlpin(cin)) {
                throw new BadRequestException("A startup with this CIN / LLPIN is already registered.");
            }
        }
        if (request.getCompanyPan() != null && !request.getCompanyPan().isBlank()) {
            String pan = request.getCompanyPan().trim().toUpperCase();
            if (startupRepository.existsByCompanyPan(pan)) {
                throw new BadRequestException("A startup with this Company PAN is already registered.");
            }
        }

        Category category = null;
        if (request.getCategoryId() != null) {
            category = categoryRepository.findById(request.getCategoryId()).orElse(null);
        }

        String baseSlug = toSlug(request.getName());
        String slug = baseSlug;
        int counter = 1;
        while (startupRepository.findBySlug(slug).isPresent()) {
            slug = baseSlug + "-" + counter++;
        }

        Startup startup = Startup.builder()
                .founder(founder)
                .category(category)
                .name(request.getName())
                .slug(slug)
                .shortDescription(request.getShortDescription())
                .fullDescription(request.getFullDescription())
                .industry(request.getIndustry())
                .website(request.getWebsite())
                .foundingYear(request.getFoundingYear())
                .headquarters(request.getHeadquarters())
                .state(request.getState())
                .city(request.getCity())
                .pincode(request.getPincode())
                .teamSize(request.getTeamSize() != null ? request.getTeamSize() : 1)
                .businessModel(request.getBusinessModel())
                .entityType(request.getEntityType())
                .cinLlpin(request.getCinLlpin() != null ? request.getCinLlpin().trim().toUpperCase() : null)
                .companyPan(request.getCompanyPan() != null ? request.getCompanyPan().trim().toUpperCase() : null)
                .incorporationDate(request.getIncorporationDate())
                .registeredAddress(request.getRegisteredAddress())
                .dpiitRecognitionNumber(request.getDpiitRecognitionNumber() != null ? request.getDpiitRecognitionNumber().trim().toUpperCase() : null)
                .dpiitCertificateUrl(request.getDpiitCertificateUrl())
                .incorporationCertificateUrl(request.getIncorporationCertificateUrl())
                .targetMarket(request.getTargetMarket())
                .fundingStage(request.getFundingStage() != null ? request.getFundingStage() : "Seed")
                .fundingAmountRequired(request.getFundingAmountRequired())
                .currentTraction(request.getCurrentTraction())
                .valuation(request.getValuation())
                .logoUrl(request.getLogoUrl())
                .bannerUrl(request.getBannerUrl())
                .isVerified(false)
                .verificationStatus("NOT_SUBMITTED")
                .isFeatured(false)
                .isPublished(false) // Must be verified before published
                .build();

        startup = startupRepository.save(startup);

        // Record initial history
        StartupVerificationHistory history = StartupVerificationHistory.builder()
                .startup(startup)
                .status("NOT_SUBMITTED")
                .notes("Startup profile created. Statutory documents pending submission.")
                .reviewedBy("System")
                .createdAt(LocalDateTime.now())
                .build();
        verificationHistoryRepository.save(history);

        // Notify founder
        notificationService.createNotification(
                founderId,
                "Startup Created: " + startup.getName(),
                "Your startup profile has been created. Please complete statutory verification to enable fundraising and investor discovery.",
                "VERIFICATION",
                "/founder/startups"
        );

        return mapToDto(startup);
    }

    @Transactional
    public StartupDto.Response updateStartup(Long founderId, Long startupId, StartupDto.CreateRequest request) {
        Startup startup = startupRepository.findById(startupId)
                .orElseThrow(() -> new ResourceNotFoundException("Startup", "id", startupId));

        if (!startup.getFounder().getId().equals(founderId)) {
            throw new BadRequestException("You do not have permission to edit this startup.");
        }

        // Validate CIN/PAN uniqueness
        if (request.getCinLlpin() != null && !request.getCinLlpin().isBlank()) {
            String cin = request.getCinLlpin().trim().toUpperCase();
            if (startupRepository.existsByCinLlpinAndIdNot(cin, startupId)) {
                throw new BadRequestException("Another startup with this CIN / LLPIN is already registered.");
            }
            startup.setCinLlpin(cin);
        }
        if (request.getCompanyPan() != null && !request.getCompanyPan().isBlank()) {
            String pan = request.getCompanyPan().trim().toUpperCase();
            if (startupRepository.existsByCompanyPanAndIdNot(pan, startupId)) {
                throw new BadRequestException("Another startup with this Company PAN is already registered.");
            }
            startup.setCompanyPan(pan);
        }

        if (request.getCategoryId() != null) {
            Category category = categoryRepository.findById(request.getCategoryId()).orElse(null);
            startup.setCategory(category);
        }

        startup.setName(request.getName());
        startup.setShortDescription(request.getShortDescription());
        startup.setFullDescription(request.getFullDescription());
        startup.setIndustry(request.getIndustry());
        startup.setWebsite(request.getWebsite());
        startup.setFoundingYear(request.getFoundingYear());
        startup.setHeadquarters(request.getHeadquarters());
        startup.setState(request.getState());
        startup.setCity(request.getCity());
        startup.setPincode(request.getPincode());
        startup.setTeamSize(request.getTeamSize());
        startup.setBusinessModel(request.getBusinessModel());
        if (request.getEntityType() != null) startup.setEntityType(request.getEntityType());
        if (request.getIncorporationDate() != null) startup.setIncorporationDate(request.getIncorporationDate());
        if (request.getRegisteredAddress() != null) startup.setRegisteredAddress(request.getRegisteredAddress());
        if (request.getDpiitRecognitionNumber() != null) startup.setDpiitRecognitionNumber(request.getDpiitRecognitionNumber().trim().toUpperCase());
        if (request.getDpiitCertificateUrl() != null) startup.setDpiitCertificateUrl(request.getDpiitCertificateUrl());
        if (request.getIncorporationCertificateUrl() != null) startup.setIncorporationCertificateUrl(request.getIncorporationCertificateUrl());
        startup.setTargetMarket(request.getTargetMarket());
        startup.setFundingStage(request.getFundingStage());
        startup.setFundingAmountRequired(request.getFundingAmountRequired());
        startup.setCurrentTraction(request.getCurrentTraction());
        startup.setValuation(request.getValuation());
        if (request.getLogoUrl() != null) startup.setLogoUrl(request.getLogoUrl());
        if (request.getBannerUrl() != null) startup.setBannerUrl(request.getBannerUrl());

        startup = startupRepository.save(startup);
        return mapToDto(startup);
    }

    @Transactional
    public StartupDto.Response submitVerification(Long founderId, Long startupId, StartupDto.VerificationSubmitRequest request) {
        Startup startup = startupRepository.findById(startupId)
                .orElseThrow(() -> new ResourceNotFoundException("Startup", "id", startupId));

        if (!startup.getFounder().getId().equals(founderId)) {
            throw new BadRequestException("You do not have permission to submit verification for this startup.");
        }

        // Validate CIN/LLPIN format and uniqueness if Private Limited or LLP
        if ("Private Limited Company".equalsIgnoreCase(request.getEntityType()) || "Pvt Ltd".equalsIgnoreCase(request.getEntityType())) {
            if (request.getCinLlpin() == null || request.getCinLlpin().isBlank()) {
                throw new BadRequestException("21-character MCA Corporate Identity Number (CIN) is required for Private Limited companies.");
            }
            if (request.getCompanyPan() == null || request.getCompanyPan().isBlank()) {
                throw new BadRequestException("10-character Company PAN is required for Private Limited companies.");
            }
        }

        if (request.getCinLlpin() != null && !request.getCinLlpin().isBlank()) {
            String cin = request.getCinLlpin().trim().toUpperCase();
            if (startupRepository.existsByCinLlpinAndIdNot(cin, startupId)) {
                throw new BadRequestException("A startup with this CIN / LLPIN already exists in the system.");
            }
            startup.setCinLlpin(cin);
        }

        // Validate Company PAN format (10 alphanumeric e.g. AABCN1234F)
        if (request.getCompanyPan() != null && !request.getCompanyPan().isBlank()) {
            String pan = request.getCompanyPan().trim().toUpperCase();
            if (!pan.matches("^[A-Z]{5}[0-9]{4}[A-Z]{1}$")) {
                throw new BadRequestException("Invalid Company PAN format. Expected 10-character alphanumeric (e.g. AABCN1234F).");
            }
            if (startupRepository.existsByCompanyPanAndIdNot(pan, startupId)) {
                throw new BadRequestException("A startup with this Company PAN already exists in the system.");
            }
            startup.setCompanyPan(pan);
        }

        startup.setEntityType(request.getEntityType());
        if (request.getIncorporationDate() != null) startup.setIncorporationDate(request.getIncorporationDate());
        if (request.getRegisteredAddress() != null) startup.setRegisteredAddress(request.getRegisteredAddress());
        if (request.getDpiitRecognitionNumber() != null) startup.setDpiitRecognitionNumber(request.getDpiitRecognitionNumber().trim().toUpperCase());
        if (request.getDpiitCertificateUrl() != null && !request.getDpiitCertificateUrl().isBlank()) {
            startup.setDpiitCertificateUrl(request.getDpiitCertificateUrl());
            syncDocument(startup, "DPIIT Recognition Certificate", "DPIIT_CERTIFICATE", request.getDpiitCertificateUrl());
        }
        if (request.getIncorporationCertificateUrl() != null && !request.getIncorporationCertificateUrl().isBlank()) {
            startup.setIncorporationCertificateUrl(request.getIncorporationCertificateUrl());
            syncDocument(startup, "Certificate of Incorporation (ROC)", "INCORPORATION_CERTIFICATE", request.getIncorporationCertificateUrl());
        }
        if (request.getPanCertificateUrl() != null && !request.getPanCertificateUrl().isBlank()) {
            syncDocument(startup, "Company PAN Card", "PAN_CARD", request.getPanCertificateUrl());
        }

        startup.setVerificationStatus("PENDING");
        startup.setRejectionReason(null);
        startup = startupRepository.save(startup);

        // Record History
        StartupVerificationHistory history = StartupVerificationHistory.builder()
                .startup(startup)
                .status("PENDING")
                .notes("Founder submitted entity documents for verification.")
                .reviewedBy("Pending Review")
                .createdAt(LocalDateTime.now())
                .build();
        verificationHistoryRepository.save(history);

        // Notify Founder
        notificationService.createNotification(
                founderId,
                "Verification Submitted",
                "Your verification request for " + startup.getName() + " has been received. Our compliance team will review your MCA & DPIIT details.",
                "VERIFICATION",
                "/founder/startups"
        );

        // Notify Admins
        notificationService.notifyAdmins(
                "New Startup Verification Request",
                startup.getName() + " has submitted documents for statutory verification.",
                "VERIFICATION",
                "/admin/verifications"
        );

        return mapToDto(startup);
    }

    @Transactional
    public StartupDto.Response reviewVerification(Long adminId, Long startupId, StartupDto.VerificationReviewRequest request) {
        User admin = userRepository.findById(adminId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", adminId));

        Startup startup = startupRepository.findById(startupId)
                .orElseThrow(() -> new ResourceNotFoundException("Startup", "id", startupId));

        String status = request.getStatus().toUpperCase().trim();
        if ("ACTION_REQUIRED".equals(status)) {
            status = "RESUBMISSION_REQUIRED";
        } else if ("PENDING_REVIEW".equals(status)) {
            status = "UNDER_REVIEW";
        }
        String notes = request.getNotes() != null ? request.getNotes() : "";

        if ("VERIFIED".equals(status)) {
            // Statutory validation gating: cannot approve if required legal details are missing
            if (startup.getCinLlpin() == null || startup.getCinLlpin().isBlank()) {
                throw new BadRequestException("Cannot approve verification: Corporate Identity Number (CIN/LLPIN) is missing.");
            }
            if (startup.getCompanyPan() == null || startup.getCompanyPan().isBlank()) {
                throw new BadRequestException("Cannot approve verification: Company PAN is missing.");
            }

            startup.setVerificationStatus("VERIFIED");
            startup.setIsVerified(true);
            startup.setIsPublished(true); // Now allowed to publish and raise funds
            startup.setRejectionReason(null);
            startup.setReviewedBy(admin.getEmail());
            startup.setReviewedAt(LocalDateTime.now());

            notificationService.createNotification(
                    startup.getFounder().getId(),
                    "Startup Verified! 🚀",
                    "Congratulations! " + startup.getName() + " has been verified. You can now publish fundraising terms and receive pitch requests.",
                    "VERIFICATION",
                    "/founder/startups"
            );
        } else if ("REJECTED".equals(status)) {
            startup.setVerificationStatus("REJECTED");
            startup.setIsVerified(false);
            startup.setIsPublished(false);
            startup.setRejectionReason(notes);
            startup.setReviewedBy(admin.getEmail());
            startup.setReviewedAt(LocalDateTime.now());

            notificationService.createNotification(
                    startup.getFounder().getId(),
                    "Startup Verification Rejected",
                    "Verification for " + startup.getName() + " was rejected: " + notes,
                    "VERIFICATION",
                    "/founder/startups"
            );
        } else if ("RESUBMISSION_REQUIRED".equals(status)) {
            startup.setVerificationStatus("RESUBMISSION_REQUIRED");
            startup.setIsVerified(false);
            startup.setIsPublished(false);
            startup.setRejectionReason(notes);
            startup.setReviewedBy(admin.getEmail());
            startup.setReviewedAt(LocalDateTime.now());

            notificationService.createNotification(
                    startup.getFounder().getId(),
                    "Verification Action Required",
                    "Document resubmission required for " + startup.getName() + ": " + notes,
                    "VERIFICATION",
                    "/founder/startups"
            );
        } else if ("UNDER_REVIEW".equals(status)) {
            startup.setVerificationStatus("UNDER_REVIEW");
            startup.setReviewedBy(admin.getEmail());
            startup.setReviewedAt(LocalDateTime.now());
        } else {
            throw new BadRequestException("Invalid verification status. Allowed: VERIFIED, REJECTED, RESUBMISSION_REQUIRED, UNDER_REVIEW");
        }

        startup = startupRepository.save(startup);

        StartupVerificationHistory history = StartupVerificationHistory.builder()
                .startup(startup)
                .status(status)
                .notes(notes)
                .reviewedBy(admin.getEmail())
                .createdAt(LocalDateTime.now())
                .build();
        verificationHistoryRepository.save(history);

        return mapToDto(startup);
    }

    @Transactional(readOnly = true)
    public List<StartupVerificationHistory> getVerificationHistory(Long startupId) {
        return verificationHistoryRepository.findByStartupIdOrderByCreatedAtDesc(startupId);
    }

    @Transactional(readOnly = true)
    public List<StartupDto.Response> getStartupsByVerificationStatus(String status) {
        List<Startup> startups;
        if (status != null && !status.isBlank() && !"ALL".equalsIgnoreCase(status)) {
            String clean = status.toUpperCase().trim();
            if ("PENDING".equals(clean) || "PENDING_REVIEW".equals(clean)) {
                startups = startupRepository.findByVerificationStatusInOrderByCreatedAtDesc(List.of("PENDING", "PENDING_REVIEW", "UNDER_REVIEW"));
            } else if ("RESUBMISSION_REQUIRED".equals(clean) || "ACTION_REQUIRED".equals(clean)) {
                startups = startupRepository.findByVerificationStatusInOrderByCreatedAtDesc(List.of("RESUBMISSION_REQUIRED", "ACTION_REQUIRED"));
            } else {
                startups = startupRepository.findByVerificationStatusOrderByCreatedAtDesc(clean);
            }
        } else {
            startups = startupRepository.findAllByOrderByCreatedAtDesc();
        }
        return startups.stream().map(this::mapToDto).collect(Collectors.toList());
    }

    @Transactional
    public StartupDto.Response deactivateStartup(Long founderId, Long startupId) {
        Startup startup = startupRepository.findById(startupId)
                .orElseThrow(() -> new ResourceNotFoundException("Startup", "id", startupId));

        if (!startup.getFounder().getId().equals(founderId)) {
            throw new BadRequestException("You do not have permission to deactivate this startup.");
        }
        if ("DELETED".equalsIgnoreCase(startup.getStatus())) {
            throw new BadRequestException("This startup has already been deleted.");
        }

        startup.setStatus("INACTIVE");
        startup.setIsPublished(false);
        startup.setDeactivatedAt(LocalDateTime.now());
        startup = startupRepository.save(startup);
        return mapToDto(startup);
    }

    @Transactional
    public StartupDto.Response reactivateStartup(Long founderId, Long startupId) {
        Startup startup = startupRepository.findById(startupId)
                .orElseThrow(() -> new ResourceNotFoundException("Startup", "id", startupId));

        if (!startup.getFounder().getId().equals(founderId)) {
            throw new BadRequestException("You do not have permission to reactivate this startup.");
        }
        if ("DELETED".equalsIgnoreCase(startup.getStatus())) {
            throw new BadRequestException("Deleted startups cannot be reactivated.");
        }

        startup.setStatus("ACTIVE");
        startup.setDeactivatedAt(null);
        startup.setIsPublished(true);
        startup = startupRepository.save(startup);
        return mapToDto(startup);
    }

    @Transactional
    public void deleteStartup(Long founderId, Long startupId) {
        Startup startup = startupRepository.findById(startupId)
                .orElseThrow(() -> new ResourceNotFoundException("Startup", "id", startupId));

        if (!startup.getFounder().getId().equals(founderId)) {
            throw new BadRequestException("You do not have permission to delete this startup.");
        }
        if ("DELETED".equalsIgnoreCase(startup.getStatus())) {
            throw new BadRequestException("This startup has already been deleted.");
        }

        if (subscriptionRepository.existsByStartupIdAndStatus(startupId, "ACTIVE")) {
            throw new BadRequestException("Cannot delete this startup while it has an active subscription. Deactivate it instead.");
        }
        if (paymentTransactionRepository.existsByStartupId(startupId)) {
            throw new BadRequestException("Cannot delete a startup with linked payment history. Please deactivate it instead to preserve financial audit records.");
        }
        if (pitchRequestRepository.existsByStartupIdAndStatusIn(startupId, List.of(PitchRequestStatus.PENDING, PitchRequestStatus.ACCEPTED))) {
            throw new BadRequestException("Cannot delete a startup with active or accepted investor pitch requests. Please deactivate it instead.");
        }
        if (appointmentRepository.existsByStartupIdAndStatusIn(startupId, List.of(
                AppointmentStatus.REQUESTED, AppointmentStatus.PENDING, AppointmentStatus.ACCEPTED, AppointmentStatus.CONFIRMED))) {
            throw new BadRequestException("Cannot delete a startup with scheduled or pending appointments. Please deactivate it instead.");
        }

        startup.setStatus("DELETED");
        startup.setIsPublished(false);
        startup.setDeletedAt(LocalDateTime.now());
        startupRepository.save(startup);
    }

    @Transactional(readOnly = true)
    public List<StartupDto.Response> getFounderStartups(Long founderId) {
        return startupRepository.findByFounderIdAndStatusNot(founderId, "DELETED").stream()
                .map(this::mapToDto)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public StartupDto.Response getStartupById(Long id) {
        Startup startup = startupRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Startup", "id", id));
        return mapToDto(startup);
    }

    @Transactional(readOnly = true)
    public StartupDto.Response getStartupBySlug(String slug) {
        Startup startup = startupRepository.findBySlug(slug)
                .orElseThrow(() -> new ResourceNotFoundException("Startup", "slug", slug));
        return mapToDto(startup);
    }

    @Transactional(readOnly = true)
    public PagedResponse<StartupDto.Response> getPublicStartups(String industry, String stage, String city, int page, int size) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("isFeatured").descending().and(Sort.by("createdAt").descending()));
        Page<Startup> startupPage;

        // Restriction: ONLY ACTIVE published startups are discoverable
        if (industry != null && !industry.isBlank() && !industry.equalsIgnoreCase("All")) {
            startupPage = startupRepository.findByIndustryAndIsPublishedTrueAndStatus(industry, "ACTIVE", pageable);
        } else if (stage != null && !stage.isBlank() && !stage.equalsIgnoreCase("All")) {
            startupPage = startupRepository.findByFundingStageAndIsPublishedTrueAndStatus(stage, "ACTIVE", pageable);
        } else if (city != null && !city.isBlank() && !city.equalsIgnoreCase("All")) {
            startupPage = startupRepository.findByCityAndIsPublishedTrueAndStatus(city, "ACTIVE", pageable);
        } else {
            startupPage = startupRepository.findByIsPublishedTrueAndStatus("ACTIVE", pageable);
        }

        return PagedResponse.from(startupPage.map(this::mapToDto));
    }

    @Transactional(readOnly = true)
    public PagedResponse<StartupDto.Response> getInvestorExploreStartups(
            Long investorUserId, String industry, String stage, String city, int page, int size) {
        Pageable unpaged = PageRequest.of(0, 500, Sort.by("isFeatured").descending().and(Sort.by("createdAt").descending()));
        Page<Startup> startupPage;

        if (industry != null && !industry.isBlank() && !industry.equalsIgnoreCase("All")) {
            startupPage = startupRepository.findByIndustryAndIsPublishedTrueAndStatus(industry, "ACTIVE", unpaged);
        } else if (stage != null && !stage.isBlank() && !stage.equalsIgnoreCase("All")) {
            startupPage = startupRepository.findByFundingStageAndIsPublishedTrueAndStatus(stage, "ACTIVE", unpaged);
        } else if (city != null && !city.isBlank() && !city.equalsIgnoreCase("All")) {
            startupPage = startupRepository.findByCityAndIsPublishedTrueAndStatus(city, "ACTIVE", unpaged);
        } else {
            startupPage = startupRepository.findByIsPublishedTrueAndStatus("ACTIVE", unpaged);
        }

        InvestorProfile profile = investorProfileRepository.findByUserId(investorUserId).orElse(null);
        List<String> preferredSectors = parseCsvTokens(profile != null ? profile.getTargetIndustries() : null);
        List<String> preferredStages = parseCsvTokens(profile != null ? profile.getPreferredStages() : null)
                .stream().map(this::normalizeStageToken).filter(s -> !s.isEmpty()).toList();
        java.math.BigDecimal rangeMin = profile != null ? profile.getInvestmentRangeMin() : null;
        java.math.BigDecimal rangeMax = profile != null ? profile.getInvestmentRangeMax() : null;

        boolean hasPreferences = !preferredSectors.isEmpty() || !preferredStages.isEmpty();

        List<StartupDto.Response> responses = startupPage.getContent().stream()
                .map(s -> {
                    StartupDto.Response dto = mapToDto(s);
                    if (!hasPreferences) {
                        dto.setMatchesInterests(false);
                        dto.setRelevanceScore(0);
                        dto.setMatchReasons(List.of());
                        return dto;
                    }
                    applyInterestMatchScore(dto, s, preferredSectors, preferredStages, rangeMin, rangeMax);
                    return dto;
                })
                .collect(Collectors.toList());

        if (hasPreferences) {
            responses.sort((a, b) -> {
                int matchCmp = Boolean.compare(Boolean.TRUE.equals(b.getMatchesInterests()), Boolean.TRUE.equals(a.getMatchesInterests()));
                if (matchCmp != 0) return matchCmp;
                int scoreCmp = Integer.compare(b.getRelevanceScore() != null ? b.getRelevanceScore() : 0,
                        a.getRelevanceScore() != null ? a.getRelevanceScore() : 0);
                if (scoreCmp != 0) return scoreCmp;
                int featCmp = Boolean.compare(Boolean.TRUE.equals(b.getIsFeatured()), Boolean.TRUE.equals(a.getIsFeatured()));
                if (featCmp != 0) return featCmp;
                if (a.getCreatedAt() != null && b.getCreatedAt() != null) {
                    return b.getCreatedAt().compareTo(a.getCreatedAt());
                }
                return 0;
            });
        }

        int safeSize = Math.max(1, size);
        int fromIdx = Math.min(page * safeSize, responses.size());
        int toIdx = Math.min(fromIdx + safeSize, responses.size());
        List<StartupDto.Response> pagedContent = responses.subList(fromIdx, toIdx);
        int totalPages = (int) Math.ceil((double) responses.size() / safeSize);

        return PagedResponse.<StartupDto.Response>builder()
                .content(pagedContent)
                .page(page)
                .size(safeSize)
                .totalElements(responses.size())
                .totalPages(totalPages)
                .last(toIdx >= responses.size())
                .build();
    }

    private List<String> parseCsvTokens(String csv) {
        if (csv == null || csv.isBlank()) return List.of();
        return java.util.Arrays.stream(csv.split(","))
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .collect(Collectors.toList());
    }

    private void applyInterestMatchScore(
            StartupDto.Response dto,
            Startup s,
            List<String> preferredSectors,
            List<String> preferredStages,
            java.math.BigDecimal rangeMin,
            java.math.BigDecimal rangeMax) {
        int score = 0;
        boolean matchedCore = false;
        List<String> reasons = new ArrayList<>();

        String primarySector = String.join(" ",
                safeLower(s.getIndustry()),
                safeLower(s.getCategory() != null ? s.getCategory().getName() : "")
        ).trim();
        String sectorHaystack = !primarySector.isEmpty() ? primarySector : safeLower(s.getBusinessModel());

        for (String sector : preferredSectors) {
            if (matchesSectorKeywords(sector, sectorHaystack)) {
                score += 50;
                matchedCore = true;
                reasons.add("Sector: " + sector);
            }
        }

        String startupStage = normalizeStageToken(s.getFundingStage());
        if (!startupStage.isEmpty() && preferredStages.contains(startupStage)) {
            score += 30;
            matchedCore = true;
            reasons.add("Stage: " + s.getFundingStage());
        }

        if (matchedCore && s.getFundingAmountRequired() != null && s.getFundingAmountRequired().compareTo(java.math.BigDecimal.ZERO) > 0) {
            boolean aboveMin = rangeMin == null || rangeMin.compareTo(java.math.BigDecimal.ZERO) <= 0
                    || s.getFundingAmountRequired().compareTo(rangeMin) >= 0;
            boolean belowMax = rangeMax == null || rangeMax.compareTo(java.math.BigDecimal.ZERO) <= 0
                    || s.getFundingAmountRequired().compareTo(rangeMax) <= 0;
            if (aboveMin && belowMax) {
                score += 15;
                reasons.add("Within Ticket Range");
            }
        }

        dto.setMatchesInterests(matchedCore);
        dto.setRelevanceScore(score);
        dto.setMatchReasons(reasons);
    }

    private String safeLower(String val) {
        return val != null ? val.toLowerCase(Locale.ENGLISH) : "";
    }

    private boolean matchesSectorKeywords(String interest, String searchable) {
        String norm = safeLower(interest).trim();
        if (norm.isEmpty()) return false;
        if (searchable.contains(norm)) return true;

        if (norm.contains("ai") || norm.contains("ml") || norm.contains("machine learning") || norm.contains("artificial intelligence")) {
            return searchable.contains("ai") || searchable.contains("artificial intelligence")
                    || searchable.contains("machine learning") || searchable.contains("deeptech")
                    || searchable.contains("llm") || searchable.contains("nlp");
        }
        if (norm.contains("saas")) {
            return searchable.contains("saas") || searchable.contains("enterprise software") || searchable.contains("b2b");
        }
        if (norm.contains("health")) {
            return searchable.contains("health") || searchable.contains("medtech") || searchable.contains("clinical") || searchable.contains("hospital");
        }
        if (norm.contains("fintech") || norm.contains("finance")) {
            return searchable.contains("fintech") || searchable.contains("payment") || searchable.contains("upi") || searchable.contains("bfsi") || searchable.contains("treasury") || searchable.contains("bank");
        }
        if (norm.contains("agri")) {
            return searchable.contains("agri") || searchable.contains("farm") || searchable.contains("kisan");
        }
        if (norm.contains("clean") || norm.contains("ev") || norm.contains("climate")) {
            return searchable.contains("clean") || searchable.contains("ev") || searchable.contains("electric") || searchable.contains("climate") || searchable.contains("mobility") || searchable.contains("solar");
        }
        if (norm.contains("logistics") || norm.contains("supply")) {
            return searchable.contains("logistics") || searchable.contains("supply chain") || searchable.contains("fleet");
        }
        if (norm.contains("deep")) {
            return searchable.contains("deeptech") || searchable.contains("deep tech") || searchable.contains("ai");
        }
        if (norm.contains("consumer")) {
            return searchable.contains("consumer") || searchable.contains("d2c") || searchable.contains("retail");
        }
        if (norm.contains("edtech") || norm.contains("education")) {
            return searchable.contains("edtech") || searchable.contains("education") || searchable.contains("learning");
        }
        if (norm.contains("space")) {
            return searchable.contains("space") || searchable.contains("aerospace") || searchable.contains("satellite");
        }
        if (norm.contains("bio")) {
            return searchable.contains("bio") || searchable.contains("life sciences") || searchable.contains("genomic");
        }
        return false;
    }

    private String normalizeStageToken(String stage) {
        if (stage == null) return "";
        String raw = stage.trim().toUpperCase(Locale.ENGLISH).replaceAll("[\\s-]+", "_");
        if (raw.contains("PRE_SEED")) return "PRE_SEED";
        if (raw.contains("PRE_SERIES_A")) return "PRE_SERIES_A";
        if (raw.contains("SERIES_A")) return "SERIES_A";
        if (raw.contains("SERIES_B")) return "SERIES_B";
        if (raw.contains("SEED")) return "SEED";
        return raw;
    }

    @Transactional(readOnly = true)
    public List<StartupDto.Response> getFeaturedStartups() {
        Pageable pageable = PageRequest.of(0, 6, Sort.by("createdAt").descending());
        return startupRepository.findByIsFeaturedTrueAndIsPublishedTrueAndStatus("ACTIVE", pageable).stream()
                .map(this::mapToDto)
                .collect(Collectors.toList());
    }

    @Transactional
    public void saveStartupForUser(Long userId, Long startupId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", userId));
        Startup startup = startupRepository.findById(startupId)
                .orElseThrow(() -> new ResourceNotFoundException("Startup", "id", startupId));

        if (!savedStartupRepository.existsByUserIdAndStartupId(userId, startupId)) {
            SavedStartup saved = SavedStartup.builder().user(user).startup(startup).build();
            savedStartupRepository.save(saved);
        }
    }

    @Transactional
    public void unsaveStartupForUser(Long userId, Long startupId) {
        savedStartupRepository.deleteByUserIdAndStartupId(userId, startupId);
    }

    @Transactional(readOnly = true)
    public List<StartupDto.Response> getSavedStartups(Long userId) {
        return savedStartupRepository.findByUserIdOrderByCreatedAtDesc(userId).stream()
                .map(s -> mapToDto(s.getStartup()))
                .collect(Collectors.toList());
    }

    public StartupDto.Response mapToDto(Startup s) {
        List<StartupDto.DocumentInfo> documents = new ArrayList<>();
        if (s.getIncorporationCertificateUrl() != null && !s.getIncorporationCertificateUrl().isBlank()) {
            documents.add(StartupDto.DocumentInfo.builder()
                    .startupId(s.getId())
                    .title("Certificate of Incorporation (ROC)")
                    .documentType("INCORPORATION_CERTIFICATE")
                    .filePath(s.getIncorporationCertificateUrl())
                    .status(s.getVerificationStatus() != null ? s.getVerificationStatus() : "PENDING")
                    .isPrivate(true)
                    .createdAt(s.getCreatedAt())
                    .build());
        }
        if (s.getDpiitCertificateUrl() != null && !s.getDpiitCertificateUrl().isBlank()) {
            documents.add(StartupDto.DocumentInfo.builder()
                    .startupId(s.getId())
                    .title("DPIIT Recognition Certificate")
                    .documentType("DPIIT_CERTIFICATE")
                    .filePath(s.getDpiitCertificateUrl())
                    .status(s.getVerificationStatus() != null ? s.getVerificationStatus() : "PENDING")
                    .isPrivate(true)
                    .createdAt(s.getCreatedAt())
                    .build());
        }
        if (startupDocumentRepository != null && s.getId() != null) {
            List<StartupDocument> dbDocs = startupDocumentRepository.findByStartupId(s.getId());
            for (StartupDocument doc : dbDocs) {
                if ("PITCH_DECK".equalsIgnoreCase(doc.getDocumentType())) {
                    continue;
                }
                boolean exists = documents.stream().anyMatch(d -> d.getFilePath().equals(doc.getFilePath()));
                if (!exists) {
                    documents.add(mapDocToInfo(doc, s));
                }
            }
        }

        return StartupDto.Response.builder()
                .id(s.getId())
                .founderId(s.getFounder().getId())
                .founderName(s.getFounder().getFullName())
                .founderEmail(s.getFounder().getEmail())
                .categoryId(s.getCategory() != null ? s.getCategory().getId() : null)
                .categoryName(s.getCategory() != null ? s.getCategory().getName() : null)
                .name(s.getName())
                .slug(s.getSlug())
                .logoUrl(s.getLogoUrl())
                .bannerUrl(s.getBannerUrl())
                .shortDescription(s.getShortDescription())
                .fullDescription(s.getFullDescription())
                .industry(s.getIndustry())
                .website(s.getWebsite())
                .foundingYear(s.getFoundingYear())
                .headquarters(s.getHeadquarters())
                .state(s.getState())
                .city(s.getCity())
                .pincode(s.getPincode())
                .teamSize(s.getTeamSize())
                .businessModel(s.getBusinessModel())
                .entityType(s.getEntityType())
                .cinLlpin(s.getCinLlpin())
                .companyPan(s.getCompanyPan())
                .incorporationDate(s.getIncorporationDate())
                .registeredAddress(s.getRegisteredAddress())
                .dpiitRecognitionNumber(s.getDpiitRecognitionNumber())
                .dpiitCertificateUrl(s.getDpiitCertificateUrl())
                .incorporationCertificateUrl(s.getIncorporationCertificateUrl())
                .verificationStatus(s.getVerificationStatus() != null ? s.getVerificationStatus() : (s.getIsVerified() ? "VERIFIED" : "NOT_SUBMITTED"))
                .rejectionReason(s.getRejectionReason())
                .reviewedBy(s.getReviewedBy())
                .reviewedAt(s.getReviewedAt())
                .targetMarket(s.getTargetMarket())
                .fundingStage(s.getFundingStage())
                .fundingAmountRequired(s.getFundingAmountRequired())
                .currentTraction(s.getCurrentTraction())
                .valuation(s.getValuation())
                .isVerified(s.getIsVerified())
                .isFeatured(s.getIsFeatured())
                .isPublished(s.getIsPublished())
                .status(s.getStatus() != null ? s.getStatus() : "ACTIVE")
                .deactivatedAt(s.getDeactivatedAt())
                .deletedAt(s.getDeletedAt())
                .documents(documents)
                .createdAt(s.getCreatedAt())
                .updatedAt(s.getUpdatedAt())
                .build();
    }

    private StartupDto.DocumentInfo mapDocToInfo(StartupDocument doc, Startup s) {
        String safePublicRef = "PITCH_DECK".equalsIgnoreCase(doc.getDocumentType()) && doc.getId() != null
                ? "/api/v1/pitch-decks/" + doc.getId() + "/content"
                : doc.getFilePath();
        return StartupDto.DocumentInfo.builder()
                .id(doc.getId())
                .startupId(s.getId())
                .title(doc.getTitle())
                .description(doc.getDescription())
                .documentType(doc.getDocumentType())
                .filePath(safePublicRef)
                .originalFilename(doc.getOriginalFilename())
                .contentType(doc.getContentType())
                .fileSize(doc.getFileSize())
                .versionNumber(doc.getVersionNumber() != null ? doc.getVersionNumber() : 1)
                .isActive(doc.getIsActive() != null ? doc.getIsActive() : true)
                .isPrivate(doc.getIsPrivate() != null ? doc.getIsPrivate() : true)
                .archivedAt(doc.getArchivedAt())
                .status(s.getVerificationStatus() != null ? s.getVerificationStatus() : "PENDING")
                .uploadedByUserId(doc.getUploadedByUserId())
                .storageProvider(doc.getStorageProvider() != null ? doc.getStorageProvider() : "LOCAL_PRIVATE")
                .storageBucket(doc.getStorageBucket())
                .sha256Checksum(doc.getSha256Checksum())
                .createdAt(doc.getCreatedAt())
                .updatedAt(doc.getUpdatedAt())
                .build();
    }

    private void syncDocument(Startup startup, String title, String docType, String filePath) {
        if (startup.getId() == null) return;
        List<StartupDocument> existing = startupDocumentRepository.findByStartupId(startup.getId());
        for (StartupDocument d : existing) {
            if (docType.equalsIgnoreCase(d.getDocumentType())) {
                d.setFilePath(filePath);
                d.setTitle(title);
                startupDocumentRepository.save(d);
                return;
            }
        }
        StartupDocument doc = StartupDocument.builder()
                .startup(startup)
                .title(title)
                .documentType(docType)
                .filePath(filePath)
                .fileSize(0L)
                .isPrivate(true)
                .createdAt(LocalDateTime.now())
                .build();
        startupDocumentRepository.save(doc);
    }

    @Transactional(readOnly = true)
    public List<StartupDto.DocumentInfo> getDocumentsForStartup(Long startupId) {
        Startup startup = startupRepository.findById(startupId)
                .orElseThrow(() -> new ResourceNotFoundException("Startup", "id", startupId));
        return mapToDto(startup).getDocuments();
    }

    @Transactional
    public StartupDto.DocumentInfo addDocument(Long userId, Long startupId, StartupDto.DocumentCreateRequest request) {
        Startup startup = startupRepository.findById(startupId)
                .orElseThrow(() -> new ResourceNotFoundException("Startup", "id", startupId));
        if (!startup.getFounder().getId().equals(userId)) {
            throw new BadRequestException("You do not have permission to add documents to this startup.");
        }
        StartupDocument doc = StartupDocument.builder()
                .startup(startup)
                .title(request.getTitle())
                .documentType(request.getDocumentType())
                .filePath(request.getFilePath())
                .fileSize(request.getFileSize() != null ? request.getFileSize() : 0L)
                .isPrivate(request.getIsPrivate() != null ? request.getIsPrivate() : true)
                .createdAt(LocalDateTime.now())
                .build();
        doc = startupDocumentRepository.save(doc);

        if ("INCORPORATION_CERTIFICATE".equalsIgnoreCase(request.getDocumentType())) {
            startup.setIncorporationCertificateUrl(request.getFilePath());
            startupRepository.save(startup);
        } else if ("DPIIT_CERTIFICATE".equalsIgnoreCase(request.getDocumentType())) {
            startup.setDpiitCertificateUrl(request.getFilePath());
            startupRepository.save(startup);
        }

        return StartupDto.DocumentInfo.builder()
                .id(doc.getId())
                .startupId(startup.getId())
                .title(doc.getTitle())
                .documentType(doc.getDocumentType())
                .filePath(doc.getFilePath())
                .fileSize(doc.getFileSize())
                .isPrivate(doc.getIsPrivate())
                .status("PENDING")
                .createdAt(doc.getCreatedAt())
                .build();
    }

    @Transactional
    public void deleteDocument(Long userId, Long startupId, Long docId) {
        Startup startup = startupRepository.findById(startupId)
                .orElseThrow(() -> new ResourceNotFoundException("Startup", "id", startupId));
        if (!startup.getFounder().getId().equals(userId)) {
            throw new BadRequestException("You do not have permission to delete documents from this startup.");
        }
        StartupDocument doc = startupDocumentRepository.findById(docId)
                .orElseThrow(() -> new ResourceNotFoundException("Document", "id", docId));
        if (!doc.getStartup().getId().equals(startupId)) {
            throw new BadRequestException("Document does not belong to this startup.");
        }
        startupDocumentRepository.delete(doc);
    }

    @Transactional(readOnly = true)
    public List<StartupDto.DocumentInfo> getPitchDecksForFounder(Long founderId, Long startupId) {
        Startup startup = startupRepository.findById(startupId)
                .orElseThrow(() -> new ResourceNotFoundException("Startup", "id", startupId));
        if (!startup.getFounder().getId().equals(founderId)) {
            throw new BadRequestException("You do not have permission to access pitch decks for this startup.");
        }
        return startupDocumentRepository
                .findByStartupIdAndDocumentTypeOrderByVersionNumberDescCreatedAtDesc(startupId, "PITCH_DECK")
                .stream()
                .map(d -> mapDocToInfo(d, startup))
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<StartupDto.DocumentInfo> getPitchDecksForInvestor(Long investorId, Long startupId) {
        Startup startup = startupRepository.findById(startupId)
                .orElseThrow(() -> new ResourceNotFoundException("Startup", "id", startupId));
        if (!"ACTIVE".equalsIgnoreCase(startup.getStatus())) {
            throw new ResourceNotFoundException("Startup", "id", startupId);
        }
        boolean authorized = pitchRequestRepository.existsByInvestorIdAndStartupIdAndStatusIn(
                investorId, startupId, List.of(PitchRequestStatus.ACCEPTED, PitchRequestStatus.COMPLETED));
        if (!authorized) {
            pitchDeckAuditService.recordDeniedEvent(
                    startupId, null, investorId, "PITCH_DECK_LIST", "DENIED",
                    "Blocked investor metadata request without active approved pitch request");
            throw new org.springframework.security.access.AccessDeniedException(
                    "Access denied. Pitch deck requires active founder approval.");
        }
        return startupDocumentRepository
                .findByStartupIdAndDocumentTypeAndIsActiveTrueOrderByVersionNumberDesc(startupId, "PITCH_DECK")
                .stream()
                .map(d -> mapDocToInfo(d, startup))
                .collect(Collectors.toList());
    }

    @Transactional
    public StartupDto.DocumentInfo uploadPitchDeck(
            Long founderId,
            Long startupId,
            MultipartFile file,
            String title,
            String description,
            Boolean replaceActive) {
        Startup startup = startupRepository.findById(startupId)
                .orElseThrow(() -> new ResourceNotFoundException("Startup", "id", startupId));
        if (!startup.getFounder().getId().equals(founderId)) {
            pitchDeckAuditService.recordDeniedEvent(startupId, null, founderId, "UPLOAD", "DENIED", "Non-owner upload attempted");
            throw new org.springframework.security.access.AccessDeniedException("You do not own this startup.");
        }
        if ("DELETED".equalsIgnoreCase(startup.getStatus())) {
            throw new BadRequestException("Cannot upload pitch deck to a deleted startup.");
        }

        PitchDeckStorageService.ValidatedPdf validated = pitchDeckStorageService.validateUploadedPdf(file);
        PitchDeckStorageService.StoredObject stored = pitchDeckStorageService.storePdf(startupId, validated.bytes());

        try {
            List<StartupDocument> existingDecks = startupDocumentRepository
                    .findByStartupIdAndDocumentTypeOrderByVersionNumberDescCreatedAtDesc(startupId, "PITCH_DECK");
            int nextVersion = existingDecks.stream()
                    .mapToInt(d -> d.getVersionNumber() != null ? d.getVersionNumber() : 1)
                    .max()
                    .orElse(0) + 1;

            boolean replacing = Boolean.TRUE.equals(replaceActive) && existingDecks.stream().anyMatch(d -> Boolean.TRUE.equals(d.getIsActive()));
            if (Boolean.TRUE.equals(replaceActive) || existingDecks.isEmpty()) {
                for (StartupDocument prev : existingDecks) {
                    if (Boolean.TRUE.equals(prev.getIsActive())) {
                        prev.setIsActive(false);
                        prev.setArchivedAt(LocalDateTime.now());
                        prev.setUpdatedAt(LocalDateTime.now());
                        startupDocumentRepository.save(prev);
                    }
                }
            }

            String cleanTitle = (title != null && !title.isBlank())
                    ? title.trim()
                    : startup.getName() + " – Investor Pitch Deck";
            LocalDateTime now = LocalDateTime.now();

            StartupDocument deck = StartupDocument.builder()
                    .startup(startup)
                    .title(cleanTitle)
                    .description(description != null && !description.isBlank() ? description.trim() : null)
                    .documentType("PITCH_DECK")
                    .filePath(stored.logicalRef())
                    .originalFilename(validated.safeOriginalFilename())
                    .contentType("application/pdf")
                    .fileSize((long) validated.bytes().length)
                    .versionNumber(nextVersion)
                    .isActive(true)
                    .isPrivate(true)
                    .uploadedByUserId(founderId)
                    .storageProvider(stored.provider())
                    .storageBucket(stored.bucket())
                    .storageObjectPath(stored.objectPath())
                    .sha256Checksum(validated.sha256Checksum())
                    .createdAt(now)
                    .updatedAt(now)
                    .build();

            deck = startupDocumentRepository.save(deck);
            pitchDeckAuditService.recordEvent(
                    startupId,
                    deck.getId(),
                    founderId,
                    replacing ? "REPLACE" : "UPLOAD",
                    "ALLOWED",
                    "Stored v" + nextVersion + " (" + stored.provider() + "/" + stored.bucket() + "): " + validated.safeOriginalFilename()
            );
            return mapDocToInfo(deck, startup);
        } catch (RuntimeException ex) {
            StartupDocument cleanupRef = StartupDocument.builder()
                    .storageProvider(stored.provider())
                    .storageBucket(stored.bucket())
                    .storageObjectPath(stored.objectPath())
                    .filePath(stored.logicalRef())
                    .build();
            pitchDeckStorageService.deleteStoredObject(cleanupRef);
            throw ex;
        }
    }

    @Transactional
    public StartupDto.DocumentInfo updatePitchDeckMetadata(
            Long founderId, Long startupId, Long docId, StartupDto.PitchDeckUpdateRequest request) {
        Startup startup = startupRepository.findById(startupId)
                .orElseThrow(() -> new ResourceNotFoundException("Startup", "id", startupId));
        if (!startup.getFounder().getId().equals(founderId)) {
            throw new org.springframework.security.access.AccessDeniedException("You do not own this startup.");
        }
        StartupDocument doc = startupDocumentRepository.findById(docId)
                .orElseThrow(() -> new ResourceNotFoundException("Pitch deck", "id", docId));
        if (!doc.getStartup().getId().equals(startupId) || !"PITCH_DECK".equalsIgnoreCase(doc.getDocumentType())) {
            throw new BadRequestException("Pitch deck not found for this startup.");
        }
        doc.setTitle(request.getTitle().trim());
        doc.setDescription(request.getDescription() != null && !request.getDescription().isBlank() ? request.getDescription().trim() : null);
        // Pitch decks remain private regardless of client toggle
        doc.setIsPrivate(true);
        doc.setUpdatedAt(LocalDateTime.now());
        doc = startupDocumentRepository.save(doc);
        return mapDocToInfo(doc, startup);
    }

    @Transactional
    public StartupDto.DocumentInfo activatePitchDeckVersion(Long founderId, Long startupId, Long docId) {
        Startup startup = startupRepository.findById(startupId)
                .orElseThrow(() -> new ResourceNotFoundException("Startup", "id", startupId));
        if (!startup.getFounder().getId().equals(founderId)) {
            throw new org.springframework.security.access.AccessDeniedException("You do not own this startup.");
        }
        StartupDocument target = startupDocumentRepository.findById(docId)
                .orElseThrow(() -> new ResourceNotFoundException("Pitch deck", "id", docId));
        if (!target.getStartup().getId().equals(startupId)) {
            throw new BadRequestException("Pitch deck does not belong to this startup.");
        }
        List<StartupDocument> all = startupDocumentRepository
                .findByStartupIdAndDocumentTypeOrderByVersionNumberDescCreatedAtDesc(startupId, "PITCH_DECK");
        LocalDateTime now = LocalDateTime.now();
        for (StartupDocument d : all) {
            if (d.getId().equals(docId)) {
                d.setIsActive(true);
                d.setArchivedAt(null);
            } else {
                d.setIsActive(false);
                if (d.getArchivedAt() == null) d.setArchivedAt(now);
            }
            d.setUpdatedAt(now);
            startupDocumentRepository.save(d);
        }
        pitchDeckAuditService.recordEvent(
                startupId, docId, founderId, "ACTIVATE", "ALLOWED",
                "Activated pitch deck version v" + (target.getVersionNumber() != null ? target.getVersionNumber() : 1));
        return mapDocToInfo(target, startup);
    }

    @Transactional
    public void archiveOrDeletePitchDeck(Long founderId, Long startupId, Long docId, boolean permanent) {
        Startup startup = startupRepository.findById(startupId)
                .orElseThrow(() -> new ResourceNotFoundException("Startup", "id", startupId));
        if (!startup.getFounder().getId().equals(founderId)) {
            pitchDeckAuditService.recordDeniedEvent(startupId, docId, founderId, permanent ? "DELETE" : "ARCHIVE", "DENIED", "Non-owner modification attempted");
            throw new org.springframework.security.access.AccessDeniedException("You do not own this startup.");
        }
        StartupDocument doc = startupDocumentRepository.findById(docId)
                .orElseThrow(() -> new ResourceNotFoundException("Pitch deck", "id", docId));
        if (!doc.getStartup().getId().equals(startupId) || !"PITCH_DECK".equalsIgnoreCase(doc.getDocumentType())) {
            throw new BadRequestException("Pitch deck not found for this startup.");
        }

        if (permanent) {
            boolean wasActive = Boolean.TRUE.equals(doc.getIsActive());
            Integer ver = doc.getVersionNumber();
            String name = doc.getOriginalFilename();
            pitchDeckStorageService.deleteStoredObject(doc);
            startupDocumentRepository.delete(doc);
            pitchDeckAuditService.recordEvent(
                    startupId, null, founderId, "DELETE", "ALLOWED",
                    "Permanently deleted v" + (ver != null ? ver : 1) + " (" + name + ")");
            if (wasActive) {
                startupDocumentRepository
                        .findByStartupIdAndDocumentTypeOrderByVersionNumberDescCreatedAtDesc(startupId, "PITCH_DECK")
                        .stream()
                        .findFirst()
                        .ifPresent(latest -> {
                            latest.setIsActive(true);
                            latest.setArchivedAt(null);
                            latest.setUpdatedAt(LocalDateTime.now());
                            startupDocumentRepository.save(latest);
                        });
            }
        } else {
            doc.setIsActive(false);
            doc.setArchivedAt(LocalDateTime.now());
            doc.setUpdatedAt(LocalDateTime.now());
            startupDocumentRepository.save(doc);
            pitchDeckAuditService.recordEvent(
                    startupId, docId, founderId, "ARCHIVE", "ALLOWED",
                    "Archived pitch deck v" + (doc.getVersionNumber() != null ? doc.getVersionNumber() : 1));
        }
    }

    public record PitchDeckFilePayload(StartupDocument document, byte[] bytes) {}

    @Transactional
    public PitchDeckFilePayload loadAuthorizedPitchDeck(Long requesterId, boolean isAdmin, boolean isDownload, Long docId) {
        StartupDocument doc = startupDocumentRepository.findById(docId)
                .orElseThrow(() -> new ResourceNotFoundException("Pitch deck", "id", docId));
        if (!"PITCH_DECK".equalsIgnoreCase(doc.getDocumentType())) {
            throw new ResourceNotFoundException("Pitch deck", "id", docId);
        }
        Startup startup = doc.getStartup();
        boolean isOwner = startup.getFounder().getId().equals(requesterId);
        boolean isApprovedInvestor = pitchRequestRepository.existsByInvestorIdAndStartupIdAndStatusIn(
                requesterId, startup.getId(), List.of(PitchRequestStatus.ACCEPTED, PitchRequestStatus.COMPLETED));

        String action = isDownload ? "DOWNLOAD" : "PREVIEW";

        if (!isAdmin && !isOwner) {
            if (!"ACTIVE".equalsIgnoreCase(startup.getStatus())
                    || !Boolean.TRUE.equals(doc.getIsActive())
                    || !isApprovedInvestor) {
                pitchDeckAuditService.recordDeniedEvent(
                        startup.getId(), docId, requesterId, "ACCESS_DENIED", "DENIED",
                        "Unauthorized pitch deck " + action.toLowerCase() + " attempt blocked");
                throw new org.springframework.security.access.AccessDeniedException(
                        "Access denied. Confidential pitch decks require active founder approval.");
            }
        }

        byte[] bytes = pitchDeckStorageService.loadPdfBytes(doc);
        pitchDeckAuditService.recordEvent(
                startup.getId(), docId, requesterId, action, "ALLOWED",
                "Served v" + (doc.getVersionNumber() != null ? doc.getVersionNumber() : 1) + " via " +
                        (isAdmin ? "ADMIN" : (isOwner ? "OWNER" : "APPROVED_INVESTOR")));
        return new PitchDeckFilePayload(doc, bytes);
    }

    @Transactional(readOnly = true)
    public List<StartupDto.PitchDeckAuditLogResponse> getPitchDeckAuditLogs(Long requesterId, boolean isAdmin, Long startupId) {
        Startup startup = startupRepository.findById(startupId)
                .orElseThrow(() -> new ResourceNotFoundException("Startup", "id", startupId));
        if (!isAdmin && !startup.getFounder().getId().equals(requesterId)) {
            throw new org.springframework.security.access.AccessDeniedException("Only the startup owner or platform admin can view pitch deck audit logs.");
        }
        return pitchDeckAccessLogRepository.findTop100ByStartupIdOrderByCreatedAtDescIdDesc(startupId).stream()
                .map(entry -> StartupDto.PitchDeckAuditLogResponse.builder()
                        .id(entry.getId())
                        .documentId(entry.getDocumentId())
                        .startupId(startupId)
                        .actorUserId(entry.getActor() != null ? entry.getActor().getId() : null)
                        .actorName(entry.getActor() != null ? entry.getActor().getFullName() : "User")
                        .actorEmail(entry.getActor() != null ? entry.getActor().getEmail() : "")
                        .actorRole(entry.getActorRole())
                        .action(entry.getAction())
                        .outcome(entry.getOutcome())
                        .details(entry.getDetails())
                        .createdAt(entry.getCreatedAt())
                        .build())
                .collect(Collectors.toList());
    }

    @Transactional
    public java.util.Map<String, Object> migrateLocalPitchDecksToSupabase(Long adminUserId) {
        if (!pitchDeckStorageService.isSupabaseConfigured()) {
            throw new BadRequestException("Configure SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY before migrating local pitch decks.");
        }
        List<StartupDocument> docs = startupDocumentRepository.findAll().stream()
                .filter(d -> "PITCH_DECK".equalsIgnoreCase(d.getDocumentType())
                        && !"SUPABASE".equalsIgnoreCase(d.getStorageProvider()))
                .toList();
        int migrated = 0;
        int failed = 0;
        for (StartupDocument doc : docs) {
            try {
                PitchDeckStorageService.StoredObject stored = pitchDeckStorageService.migrateLocalToSupabase(doc);
                doc.setStorageProvider(stored.provider());
                doc.setStorageBucket(stored.bucket());
                doc.setStorageObjectPath(stored.objectPath());
                doc.setFilePath(stored.logicalRef());
                doc.setUpdatedAt(LocalDateTime.now());
                startupDocumentRepository.save(doc);
                pitchDeckAuditService.recordEvent(
                        doc.getStartup().getId(), doc.getId(), adminUserId, "MIGRATE_STORAGE", "ALLOWED",
                        "Migrated pitch deck to Supabase private bucket: " + stored.bucket());
                migrated++;
            } catch (Exception ex) {
                failed++;
            }
        }
        return java.util.Map.of("totalCandidates", docs.size(), "migrated", migrated, "failed", failed);
    }
}
