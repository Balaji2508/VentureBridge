package com.venturebridge.modules.appointment;

import com.venturebridge.common.BadRequestException;
import com.venturebridge.common.ResourceNotFoundException;
import com.venturebridge.modules.notification.Notification;
import com.venturebridge.modules.notification.NotificationRepository;
import com.venturebridge.modules.product.Product;
import com.venturebridge.modules.product.ProductRepository;
import com.venturebridge.modules.startup.Startup;
import com.venturebridge.modules.startup.StartupRepository;
import com.venturebridge.modules.subscription.Subscription;
import com.venturebridge.modules.subscription.SubscriptionRepository;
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
public class AppointmentService {

    private final AppointmentRepository appointmentRepository;
    private final UserRepository userRepository;
    private final StartupRepository startupRepository;
    private final ProductRepository productRepository;
    private final SubscriptionRepository subscriptionRepository;
    private final NotificationRepository notificationRepository;

    @Transactional
    public AppointmentDto.Response bookAppointment(Long senderId, AppointmentDto.BookRequest request) {
        Startup startup = null;
        if (request.getStartupId() != null) {
            startup = startupRepository.findById(request.getStartupId()).orElse(null);
        }

        Product product = null;
        if (request.getProductId() != null) {
            product = productRepository.findById(request.getProductId()).orElse(null);
            if (startup == null && product != null) {
                startup = product.getStartup();
            }
        }

        Long targetHostId = request.getEffectiveHostUserId();
        // If targetHostId is null or defaults to admin (id=1) but a startup or product exists with a founder
        if ((targetHostId == null || targetHostId.equals(1L)) && startup != null && startup.getFounder() != null) {
            targetHostId = startup.getFounder().getId();
        } else if (targetHostId == null && request.getStartupId() != null) {
            if (startup != null && startup.getFounder() != null) {
                targetHostId = startup.getFounder().getId();
            }
        }

        if (targetHostId == null) {
            throw new BadRequestException("Host user ID or Startup ID is required to schedule an appointment.");
        }

        final Long hostId = targetHostId;
        User attendee = userRepository.findById(senderId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", senderId));
        User host = userRepository.findById(hostId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", hostId));

        if (startup != null && !"ACTIVE".equalsIgnoreCase(startup.getStatus())) {
            throw new BadRequestException("This startup is currently inactive and not accepting new appointments.");
        }

        if (senderId.equals(targetHostId)) {
            throw new BadRequestException("You cannot schedule a meeting with yourself.");
        }

        LocalDateTime start = request.getStartTime();
        if (start == null && request.getScheduledTime() != null && !request.getScheduledTime().isBlank()) {
            try {
                start = LocalDateTime.parse(request.getScheduledTime(), DateTimeFormatter.ISO_DATE_TIME);
            } catch (Exception ex) {
                start = LocalDateTime.now().plusDays(2).withHour(15).withMinute(0);
            }
        }
        if (start == null) {
            start = LocalDateTime.now().plusDays(2).withHour(15).withMinute(0);
        }

        // Validate future date
        if (start.isBefore(LocalDateTime.now())) {
            throw new BadRequestException("Appointment start time cannot be in the past.");
        }

        // Prevent duplicate bookings
        if (appointmentRepository.existsByAttendeeUserIdAndHostUserIdAndStartTimeAndStatusNot(senderId, hostId, start, AppointmentStatus.CANCELLED)) {
            throw new BadRequestException("You already have an appointment request at this time.");
        }

        int duration = request.getDurationMinutes() != null ? request.getDurationMinutes() : 30;
        LocalDateTime end = request.getEndTime() != null ? request.getEndTime() : start.plusMinutes(duration);

        Appointment appointment = Appointment.builder()
                .hostUser(host)
                .attendeeUser(attendee)
                .startup(startup)
                .product(product)
                .title(request.getEffectiveTitle())
                .appointmentType(request.getEffectiveAppointmentType())
                .startTime(start)
                .endTime(end)
                .status(AppointmentStatus.PENDING)
                .meetingLink(request.getMeetingLink() != null ? request.getMeetingLink() : "https://meet.google.com/vb-apt-" + System.currentTimeMillis())
                .notes(request.getNotes())
                .build();

        appointment = appointmentRepository.save(appointment);

        // Notify Host
        try {
            String hostLink = resolveAppointmentLink(host);
            Notification notif = Notification.builder()
                    .user(host)
                    .title("New Meeting Request: " + appointment.getTitle())
                    .message(String.format("%s requested a meeting with you for %s.", attendee.getFullName(), appointment.getStartTime().toString()))
                    .notificationType("APPOINTMENT")
                    .actionLink(hostLink)
                    .isRead(false)
                    .build();
            notificationRepository.save(notif);
        } catch (Exception e) {
            log.warn("Failed to save appointment notification: {}", e.getMessage());
        }

        return mapToDto(appointment);
    }

    @Transactional
    public AppointmentDto.Response updateStatus(Long currentUserId, Long appointmentId, AppointmentDto.StatusUpdateRequest request) {
        Appointment appointment = appointmentRepository.findById(appointmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Appointment", "id", appointmentId));

        boolean isHost = appointment.getHostUser().getId().equals(currentUserId);
        boolean isAttendee = appointment.getAttendeeUser().getId().equals(currentUserId);

        if (!isHost && !isAttendee) {
            throw new BadRequestException("You are not authorized to update this appointment.");
        }

        if (request.getStatus() != null) {
            appointment.setStatus(request.getStatus());
        }

        if (request.getStatus() == AppointmentStatus.RESCHEDULED) {
            if (request.getNewStartTime() != null) appointment.setStartTime(request.getNewStartTime());
            if (request.getNewEndTime() != null) appointment.setEndTime(request.getNewEndTime());
        }

        if (request.getMeetingLink() != null && !request.getMeetingLink().isBlank()) {
            appointment.setMeetingLink(request.getMeetingLink());
        }

        if (request.getNotes() != null) {
            appointment.setNotes(request.getNotes());
        } else if (request.getReason() != null) {
            appointment.setNotes(request.getReason());
        }

        appointment = appointmentRepository.save(appointment);

        // Notify the other party
        User otherUser = isHost ? appointment.getAttendeeUser() : appointment.getHostUser();
        try {
            Notification notif = Notification.builder()
                    .user(otherUser)
                    .title("Appointment Updated: " + appointment.getTitle())
                    .message("Your appointment status has been updated to " + appointment.getStatus().name())
                    .notificationType("APPOINTMENT")
                    .actionLink(resolveAppointmentLink(otherUser))
                    .isRead(false)
                    .build();
            notificationRepository.save(notif);
        } catch (Exception e) {
            log.warn("Failed to notify appointment update: {}", e.getMessage());
        }

        return mapToDto(appointment);
    }

    private String resolveAppointmentLink(User targetUser) {
        if (targetUser == null || targetUser.getPrimaryRole() == null) return "/founder/appointments";
        String role = targetUser.getPrimaryRole().toUpperCase();
        if (role.contains("INVESTOR")) return "/investor/appointments";
        if (role.contains("CUSTOMER")) return "/customer/demos";
        if (role.contains("ADMIN")) return "/admin/appointments";
        return "/founder/appointments";
    }

    @Transactional(readOnly = true)
    public List<AppointmentDto.Response> getMyAppointments(Long userId) {
        return appointmentRepository.findAllForUser(userId).stream()
                .map(this::mapToDto)
                .collect(Collectors.toList());
    }

    public AppointmentDto.Response mapToDto(Appointment a) {
        long duration = 30;
        if (a.getStartTime() != null && a.getEndTime() != null) {
            duration = java.time.Duration.between(a.getStartTime(), a.getEndTime()).toMinutes();
        }

        return AppointmentDto.Response.builder()
                .id(a.getId())
                .hostUserId(a.getHostUser().getId())
                .hostName(a.getHostUser().getFullName())
                .hostEmail(a.getHostUser().getEmail())
                .hostRole(a.getHostUser().getPrimaryRole())
                .attendeeUserId(a.getAttendeeUser().getId())
                .attendeeName(a.getAttendeeUser().getFullName())
                .attendeeEmail(a.getAttendeeUser().getEmail())
                .attendeeRole(a.getAttendeeUser().getPrimaryRole())
                // Aliases for requester / recipient
                .requesterId(a.getAttendeeUser().getId())
                .requesterName(a.getAttendeeUser().getFullName())
                .requesterEmail(a.getAttendeeUser().getEmail())
                .requesterRole(a.getAttendeeUser().getPrimaryRole())
                .recipientId(a.getHostUser().getId())
                .recipientName(a.getHostUser().getFullName())
                .recipientEmail(a.getHostUser().getEmail())
                .startupId(a.getStartup() != null ? a.getStartup().getId() : null)
                .startupName(a.getStartup() != null ? a.getStartup().getName() : null)
                .productId(a.getProduct() != null ? a.getProduct().getId() : null)
                .productName(a.getProduct() != null ? a.getProduct().getName() : null)
                .title(a.getTitle())
                .appointmentType(a.getAppointmentType())
                .meetingType(a.getAppointmentType() != null ? a.getAppointmentType().name() : "INVESTOR_PITCH")
                .startTime(a.getStartTime())
                .endTime(a.getEndTime())
                .scheduledTime(a.getStartTime())
                .durationMinutes((int) duration)
                .status(a.getStatus())
                .meetingLink(a.getMeetingLink())
                .notes(a.getNotes())
                .createdAt(a.getCreatedAt())
                .updatedAt(a.getUpdatedAt())
                .build();
    }
}
