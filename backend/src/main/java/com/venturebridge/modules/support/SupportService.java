package com.venturebridge.modules.support;

import com.venturebridge.common.BadRequestException;
import com.venturebridge.common.ResourceNotFoundException;
import com.venturebridge.modules.notification.NotificationService;
import com.venturebridge.modules.user.User;
import com.venturebridge.modules.user.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.Year;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.concurrent.ThreadLocalRandom;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class SupportService {

    private final SupportTicketRepository ticketRepository;
    private final SupportTicketMessageRepository messageRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;

    private static final Set<String> ALLOWED_STATUSES = Set.of(
            "OPEN", "IN_PROGRESS", "WAITING_FOR_USER", "RESOLVED", "CLOSED"
    );

    @Transactional
    public SupportDto.TicketResponse createTicket(Long userId, SupportDto.CreateTicketRequest request) {
        User requester = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", userId));

        String cleanRole = normalizeRole(requester.getPrimaryRole());
        String refId = generateReferenceId();

        SupportTicket ticket = SupportTicket.builder()
                .referenceId(refId)
                .requester(requester)
                .requesterRole(cleanRole)
                .category(request.getCategory().trim().toUpperCase(Locale.ENGLISH))
                .subject(request.getSubject().trim())
                .description(request.getDescription().trim())
                .attachmentUrl(trimToNull(request.getAttachmentUrl()))
                .attachmentName(trimToNull(request.getAttachmentName()))
                .status("OPEN")
                .build();

        ticket = ticketRepository.save(ticket);

        notificationService.notifyAdmins(
                "New Support Ticket: " + refId,
                requester.getFullName() + " (" + cleanRole + ") raised a ticket: " + ticket.getSubject(),
                "SUPPORT",
                "/admin/reports?tab=SUPPORT"
        );

        return mapToDto(ticket, List.of());
    }

    @Transactional(readOnly = true)
    public List<SupportDto.TicketResponse> getMyTickets(Long userId) {
        return ticketRepository.findByRequesterIdOrderByUpdatedAtDesc(userId).stream()
                .map(t -> mapToDto(t, messageRepository.findByTicketIdOrderByCreatedAtAscIdAsc(t.getId())))
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public SupportDto.TicketResponse getMyTicketDetail(Long userId, Long ticketId) {
        SupportTicket ticket = ticketRepository.findById(ticketId)
                .orElseThrow(() -> new ResourceNotFoundException("SupportTicket", "id", ticketId));
        if (!ticket.getRequester().getId().equals(userId)) {
            throw new BadRequestException("You are not authorized to access this support ticket.");
        }
        return mapToDto(ticket, messageRepository.findByTicketIdOrderByCreatedAtAscIdAsc(ticket.getId()));
    }

    @Transactional
    public SupportDto.TicketResponse replyAsUser(Long userId, Long ticketId, SupportDto.ReplyRequest request) {
        User sender = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", userId));
        SupportTicket ticket = ticketRepository.findById(ticketId)
                .orElseThrow(() -> new ResourceNotFoundException("SupportTicket", "id", ticketId));

        if (!ticket.getRequester().getId().equals(userId)) {
            throw new BadRequestException("You are not authorized to reply to this support ticket.");
        }
        if ("CLOSED".equalsIgnoreCase(ticket.getStatus())) {
            throw new BadRequestException("This ticket is closed. Please open a new support ticket if you still need assistance.");
        }

        String cleanRole = normalizeRole(sender.getPrimaryRole());
        SupportTicketMessage msg = SupportTicketMessage.builder()
                .ticket(ticket)
                .sender(sender)
                .senderRole(cleanRole)
                .message(request.getMessage().trim())
                .attachmentUrl(trimToNull(request.getAttachmentUrl()))
                .attachmentName(trimToNull(request.getAttachmentName()))
                .createdAt(LocalDateTime.now())
                .build();
        messageRepository.save(msg);

        if ("WAITING_FOR_USER".equalsIgnoreCase(ticket.getStatus()) || "RESOLVED".equalsIgnoreCase(ticket.getStatus())) {
            ticket.setStatus("OPEN");
        }
        ticket.setUpdatedAt(LocalDateTime.now());
        ticket = ticketRepository.save(ticket);

        notificationService.notifyAdmins(
                "Support Reply: " + ticket.getReferenceId(),
                sender.getFullName() + " (" + cleanRole + ") replied on ticket: " + ticket.getSubject(),
                "SUPPORT",
                "/admin/reports?tab=SUPPORT"
        );

        return mapToDto(ticket, messageRepository.findByTicketIdOrderByCreatedAtAscIdAsc(ticket.getId()));
    }

    @Transactional(readOnly = true)
    public List<SupportDto.TicketResponse> getAllTicketsForAdmin(String status, String role, String category, String search) {
        List<SupportTicket> base;
        if (search != null && !search.isBlank()) {
            base = ticketRepository.searchTickets("%" + search.trim().toLowerCase(Locale.ENGLISH) + "%");
        } else if (status != null && !status.isBlank() && !"ALL".equalsIgnoreCase(status)) {
            base = ticketRepository.findByStatusOrderByUpdatedAtDesc(status.trim().toUpperCase(Locale.ENGLISH));
        } else {
            base = ticketRepository.findAllByOrderByUpdatedAtDesc();
        }

        return base.stream()
                .filter(t -> status == null || status.isBlank() || "ALL".equalsIgnoreCase(status)
                        || status.equalsIgnoreCase(t.getStatus()))
                .filter(t -> role == null || role.isBlank() || "ALL".equalsIgnoreCase(role)
                        || role.equalsIgnoreCase(t.getRequesterRole()))
                .filter(t -> category == null || category.isBlank() || "ALL".equalsIgnoreCase(category)
                        || category.equalsIgnoreCase(t.getCategory()))
                .map(t -> mapToDto(t, messageRepository.findByTicketIdOrderByCreatedAtAscIdAsc(t.getId())))
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public SupportDto.TicketResponse getAdminTicketDetail(Long ticketId) {
        SupportTicket ticket = ticketRepository.findById(ticketId)
                .orElseThrow(() -> new ResourceNotFoundException("SupportTicket", "id", ticketId));
        return mapToDto(ticket, messageRepository.findByTicketIdOrderByCreatedAtAscIdAsc(ticket.getId()));
    }

    @Transactional
    public SupportDto.TicketResponse replyAsAdmin(Long adminId, Long ticketId, SupportDto.ReplyRequest request) {
        User admin = userRepository.findById(adminId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", adminId));
        SupportTicket ticket = ticketRepository.findById(ticketId)
                .orElseThrow(() -> new ResourceNotFoundException("SupportTicket", "id", ticketId));

        ticket.setAssignedAdmin(admin);
        if (request.getAdminNotes() != null) {
            ticket.setAdminNotes(trimToNull(request.getAdminNotes()));
        }

        String nextStatus = trimToNull(request.getStatus());
        if (nextStatus != null) {
            String upper = nextStatus.toUpperCase(Locale.ENGLISH);
            if (!ALLOWED_STATUSES.contains(upper)) {
                throw new BadRequestException("Invalid ticket status. Allowed: OPEN, IN_PROGRESS, WAITING_FOR_USER, RESOLVED, CLOSED.");
            }
            ticket.setStatus(upper);
        } else if ("OPEN".equalsIgnoreCase(ticket.getStatus())) {
            ticket.setStatus("WAITING_FOR_USER");
        }

        SupportTicketMessage msg = SupportTicketMessage.builder()
                .ticket(ticket)
                .sender(admin)
                .senderRole("ADMIN")
                .message(request.getMessage().trim())
                .attachmentUrl(trimToNull(request.getAttachmentUrl()))
                .attachmentName(trimToNull(request.getAttachmentName()))
                .createdAt(LocalDateTime.now())
                .build();
        messageRepository.save(msg);

        ticket.setUpdatedAt(LocalDateTime.now());
        ticket = ticketRepository.save(ticket);

        notificationService.createNotification(
                ticket.getRequester().getId(),
                "Support Response: " + ticket.getReferenceId(),
                "VentureBridge Support replied to \"" + ticket.getSubject() + "\" (" + ticket.getStatus().replace('_', ' ') + ").",
                "SUPPORT",
                resolveSupportRoute(ticket.getRequesterRole())
        );

        return mapToDto(ticket, messageRepository.findByTicketIdOrderByCreatedAtAscIdAsc(ticket.getId()));
    }

    @Transactional
    public SupportDto.TicketResponse updateTicketStatus(Long adminId, Long ticketId, SupportDto.StatusUpdateRequest request) {
        User admin = userRepository.findById(adminId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", adminId));
        SupportTicket ticket = ticketRepository.findById(ticketId)
                .orElseThrow(() -> new ResourceNotFoundException("SupportTicket", "id", ticketId));

        String upper = request.getStatus().trim().toUpperCase(Locale.ENGLISH);
        if (!ALLOWED_STATUSES.contains(upper)) {
            throw new BadRequestException("Invalid ticket status. Allowed: OPEN, IN_PROGRESS, WAITING_FOR_USER, RESOLVED, CLOSED.");
        }

        ticket.setAssignedAdmin(admin);
        ticket.setStatus(upper);
        if (request.getAdminNotes() != null) {
            ticket.setAdminNotes(trimToNull(request.getAdminNotes()));
        }
        ticket.setUpdatedAt(LocalDateTime.now());
        ticket = ticketRepository.save(ticket);

        notificationService.createNotification(
                ticket.getRequester().getId(),
                "Ticket Status Updated: " + ticket.getReferenceId(),
                "Your support ticket \"" + ticket.getSubject() + "\" is now " + upper.replace('_', ' ') + ".",
                "SUPPORT",
                resolveSupportRoute(ticket.getRequesterRole())
        );

        return mapToDto(ticket, messageRepository.findByTicketIdOrderByCreatedAtAscIdAsc(ticket.getId()));
    }

    private SupportDto.TicketResponse mapToDto(SupportTicket t, List<SupportTicketMessage> messages) {
        List<SupportDto.MessageResponse> msgDtos = messages.stream()
                .map(m -> SupportDto.MessageResponse.builder()
                        .id(m.getId())
                        .ticketId(t.getId())
                        .senderId(m.getSender().getId())
                        .senderName(m.getSender().getFullName())
                        .senderEmail(m.getSender().getEmail())
                        .senderRole(m.getSenderRole())
                        .message(m.getMessage())
                        .attachmentUrl(m.getAttachmentUrl())
                        .attachmentName(m.getAttachmentName())
                        .createdAt(m.getCreatedAt())
                        .build())
                .collect(Collectors.toList());

        return SupportDto.TicketResponse.builder()
                .id(t.getId())
                .referenceId(t.getReferenceId())
                .requesterId(t.getRequester().getId())
                .requesterName(t.getRequester().getFullName())
                .requesterEmail(t.getRequester().getEmail())
                .requesterRole(t.getRequesterRole())
                .category(t.getCategory())
                .subject(t.getSubject())
                .description(t.getDescription())
                .attachmentUrl(t.getAttachmentUrl())
                .attachmentName(t.getAttachmentName())
                .status(t.getStatus())
                .assignedAdminName(t.getAssignedAdmin() != null ? t.getAssignedAdmin().getFullName() : null)
                .adminNotes(t.getAdminNotes())
                .messages(msgDtos)
                .createdAt(t.getCreatedAt())
                .updatedAt(t.getUpdatedAt())
                .build();
    }

    private String generateReferenceId() {
        return "VB-SUP-" + Year.now().getValue() + "-" + ThreadLocalRandom.current().nextInt(1000, 9999);
    }

    private String normalizeRole(String primaryRole) {
        if (primaryRole == null) return "USER";
        return primaryRole.replace("ROLE_", "").toUpperCase(Locale.ENGLISH);
    }

    private String resolveSupportRoute(String role) {
        if (role == null) return "/support";
        return switch (role.toUpperCase(Locale.ENGLISH)) {
            case "FOUNDER" -> "/founder/support";
            case "INVESTOR" -> "/investor/support";
            case "CUSTOMER" -> "/customer/support";
            default -> "/admin/reports";
        };
    }

    private String trimToNull(String val) {
        if (val == null) return null;
        String t = val.trim();
        return t.isEmpty() ? null : t;
    }
}
