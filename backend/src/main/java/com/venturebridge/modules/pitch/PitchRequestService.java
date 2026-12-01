package com.venturebridge.modules.pitch;

import com.venturebridge.common.BadRequestException;
import com.venturebridge.common.ResourceNotFoundException;
import com.venturebridge.modules.notification.Notification;
import com.venturebridge.modules.notification.NotificationRepository;
import com.venturebridge.modules.startup.PitchDeckAuditService;
import com.venturebridge.modules.startup.Startup;
import com.venturebridge.modules.startup.StartupRepository;
import com.venturebridge.modules.investor.InvestorProfile;
import com.venturebridge.modules.investor.InvestorProfileRepository;
import com.venturebridge.modules.user.User;
import com.venturebridge.modules.user.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class PitchRequestService {

    private final PitchRequestRepository pitchRequestRepository;
    private final UserRepository userRepository;
    private final StartupRepository startupRepository;
    private final InvestorProfileRepository investorProfileRepository;
    private final NotificationRepository notificationRepository;
    private final PitchDeckAuditService pitchDeckAuditService;

    @Transactional
    public PitchRequestDto.Response createPitchRequest(Long investorUserId, PitchRequestDto.CreateRequest request) {
        User investor = userRepository.findById(investorUserId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", investorUserId));

        Startup startup = startupRepository.findById(request.getStartupId())
                .orElseThrow(() -> new ResourceNotFoundException("Startup", "id", request.getStartupId()));

        if (!"ACTIVE".equalsIgnoreCase(startup.getStatus())) {
            throw new BadRequestException("This startup is currently inactive and not accepting new pitch requests.");
        }

        User founder = startup.getFounder();
        if (founder == null) {
            throw new BadRequestException("Startup does not have an assigned founder.");
        }

        if (founder.getId().equals(investorUserId)) {
            throw new BadRequestException("You cannot request a pitch from your own startup.");
        }

        LocalDateTime prefDate = request.getPreferredDate();
        if (prefDate == null && request.getScheduledTime() != null && !request.getScheduledTime().isBlank()) {
            try {
                prefDate = LocalDateTime.parse(request.getScheduledTime(), DateTimeFormatter.ISO_DATE_TIME);
            } catch (Exception ex) {
                prefDate = LocalDateTime.now().plusDays(2);
            }
        }
        if (prefDate == null) {
            prefDate = LocalDateTime.now().plusDays(2).withHour(15).withMinute(0);
        }

        PitchRequest pitchRequest = PitchRequest.builder()
                .investor(investor)
                .startup(startup)
                .founder(founder)
                .status(PitchRequestStatus.PENDING)
                .investmentRange(request.getInvestmentRange() != null ? request.getInvestmentRange() : "₹25 Lakhs - ₹1 Crore")
                .notes(request.getNotes() != null ? request.getNotes() : "Pitch meeting requested by verified investor.")
                .preferredDate(prefDate)
                .durationMinutes(request.getDurationMinutes() != null ? request.getDurationMinutes() : 30)
                .meetingType(request.getMeetingType() != null ? request.getMeetingType() : "Online Pitch (Google Meet)")
                .build();

        pitchRequest = pitchRequestRepository.save(pitchRequest);

        // Notify Founder with in-app notification
        try {
            Notification notification = Notification.builder()
                    .user(founder)
                    .title("New Pitch Request: " + startup.getName())
                    .message(String.format("Investor %s requested a pitch session for %s.", investor.getFullName(), startup.getName()))
                    .notificationType("PITCH_REQUEST")
                    .actionLink("/founder/pitch-deck")
                    .isRead(false)
                    .build();
            notificationRepository.save(notification);
        } catch (Exception e) {
            log.warn("Failed to create pitch notification: {}", e.getMessage());
        }

        return mapToDto(pitchRequest);
    }

    @Transactional
    public PitchRequestDto.Response updateStatus(Long currentUserId, Long pitchRequestId, PitchRequestDto.StatusUpdateRequest request) {
        PitchRequest pitchRequest = pitchRequestRepository.findById(pitchRequestId)
                .orElseThrow(() -> new ResourceNotFoundException("PitchRequest", "id", pitchRequestId));

        boolean isFounder = pitchRequest.getFounder().getId().equals(currentUserId);
        boolean isInvestor = pitchRequest.getInvestor().getId().equals(currentUserId);

        if (!isFounder && !isInvestor) {
            throw new BadRequestException("You are not authorized to update this pitch request.");
        }

        if (!isFounder && request.getStatus() != PitchRequestStatus.CANCELLED) {
            throw new BadRequestException("Only the startup founder can approve, decline, or revoke pitch access.");
        }

        pitchRequest.setStatus(request.getStatus());

        if (request.getStatus() == PitchRequestStatus.ACCEPTED) {
            pitchRequest.setAccessGrantedAt(LocalDateTime.now());
            pitchRequest.setAccessRevokedAt(null);
            pitchRequest.setRevokedByUserId(null);
            pitchRequest.setRevocationReason(null);
        } else if (request.getStatus() == PitchRequestStatus.REVOKED) {
            pitchRequest.setAccessRevokedAt(LocalDateTime.now());
            pitchRequest.setRevokedByUserId(currentUserId);
            pitchRequest.setRevocationReason(
                    request.getResponseNotes() != null && !request.getResponseNotes().isBlank()
                            ? request.getResponseNotes().trim()
                            : "Pitch deck access revoked by founder."
            );
        }

        if (request.getMeetingLink() != null && !request.getMeetingLink().isBlank()) {
            pitchRequest.setMeetingLink(request.getMeetingLink());
        } else if (request.getStatus() == PitchRequestStatus.ACCEPTED && pitchRequest.getMeetingLink() == null) {
            pitchRequest.setMeetingLink("https://meet.google.com/vb-pitch-" + pitchRequest.getId());
        }

        if (request.getResponseNotes() != null) {
            pitchRequest.setResponseNotes(request.getResponseNotes());
        }

        if (request.getScheduledDate() != null) {
            pitchRequest.setPreferredDate(request.getScheduledDate());
        }

        pitchRequest = pitchRequestRepository.save(pitchRequest);

        if (request.getStatus() == PitchRequestStatus.ACCEPTED) {
            pitchDeckAuditService.recordEvent(
                    pitchRequest.getStartup().getId(),
                    null,
                    currentUserId,
                    "ACCESS_GRANTED",
                    "ALLOWED",
                    "Approved investor pitch access for " + pitchRequest.getInvestor().getEmail()
            );
        } else if (request.getStatus() == PitchRequestStatus.REVOKED) {
            pitchDeckAuditService.recordEvent(
                    pitchRequest.getStartup().getId(),
                    null,
                    currentUserId,
                    "ACCESS_REVOKED",
                    "ALLOWED",
                    "Revoked pitch access for " + pitchRequest.getInvestor().getEmail()
                            + (pitchRequest.getRevocationReason() != null ? " — " + pitchRequest.getRevocationReason() : "")
            );
        }

        // Notify other party
        User recipient = isFounder ? pitchRequest.getInvestor() : pitchRequest.getFounder();
        String link = isFounder ? "/investor/pitch-requests" : "/founder/pitch-deck";
        try {
            Notification notification = Notification.builder()
                    .user(recipient)
                    .title("Pitch Request " + request.getStatus().name() + ": " + pitchRequest.getStartup().getName())
                    .message(String.format("Pitch request status has been updated to %s.", request.getStatus().name()))
                    .notificationType("PITCH_UPDATE")
                    .actionLink(link)
                    .isRead(false)
                    .build();
            notificationRepository.save(notification);
        } catch (Exception e) {
            log.warn("Failed to notify pitch update: {}", e.getMessage());
        }

        return mapToDto(pitchRequest);
    }

    @Transactional(readOnly = true)
    public List<PitchRequestDto.Response> getFounderPitchRequests(Long founderId) {
        return pitchRequestRepository.findByFounderIdOrderByCreatedAtDesc(founderId).stream()
                .map(this::mapToDto)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<PitchRequestDto.Response> getInvestorPitchRequests(Long investorId) {
        return pitchRequestRepository.findByInvestorIdOrderByCreatedAtDesc(investorId).stream()
                .map(this::mapToDto)
                .collect(Collectors.toList());
    }

    private PitchRequestDto.Response mapToDto(PitchRequest pr) {
        String firmName = "Angel Investor";
        String bio = "Accredited venture investor";
        String location = "India";

        InvestorProfile profile = investorProfileRepository.findByUserId(pr.getInvestor().getId()).orElse(null);
        if (profile != null) {
            if (profile.getFirmName() != null) firmName = profile.getFirmName();
            if (profile.getBio() != null) bio = profile.getBio();
            if (profile.getCity() != null) location = profile.getCity();
        }

        return PitchRequestDto.Response.builder()
                .id(pr.getId())
                .investorId(pr.getInvestor().getId())
                .investorName(pr.getInvestor().getFullName())
                .investorEmail(pr.getInvestor().getEmail())
                .investorFirm(firmName)
                .investorBio(bio)
                .investorLocation(location)
                .startupId(pr.getStartup().getId())
                .startupName(pr.getStartup().getName())
                .founderId(pr.getFounder().getId())
                .founderName(pr.getFounder().getFullName())
                .founderEmail(pr.getFounder().getEmail())
                .status(pr.getStatus())
                .investmentRange(pr.getInvestmentRange())
                .notes(pr.getNotes())
                .preferredDate(pr.getPreferredDate())
                .durationMinutes(pr.getDurationMinutes())
                .meetingType(pr.getMeetingType())
                .meetingLink(pr.getMeetingLink())
                .responseNotes(pr.getResponseNotes())
                .accessGrantedAt(pr.getAccessGrantedAt())
                .accessRevokedAt(pr.getAccessRevokedAt())
                .revocationReason(pr.getRevocationReason())
                .createdAt(pr.getCreatedAt())
                .updatedAt(pr.getUpdatedAt())
                .build();
    }
}
