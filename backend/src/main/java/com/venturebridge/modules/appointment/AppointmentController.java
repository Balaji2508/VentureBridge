package com.venturebridge.modules.appointment;

import com.venturebridge.common.ApiResponse;
import com.venturebridge.security.UserPrincipal;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/appointments")
@RequiredArgsConstructor
@Tag(name = "Appointments", description = "Pitch & Meeting Scheduling Lifecycle")
public class AppointmentController {

    private final AppointmentService appointmentService;

    @GetMapping
    @Operation(summary = "Get all appointments for the authenticated user")
    public ResponseEntity<ApiResponse<List<AppointmentDto.Response>>> getAppointments(
            @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(ApiResponse.ok(appointmentService.getMyAppointments(principal.getId())));
    }

    @GetMapping("/my-schedule")
    @Operation(summary = "Get all appointments for the authenticated user")
    public ResponseEntity<ApiResponse<List<AppointmentDto.Response>>> getMyAppointments(
            @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(ApiResponse.ok(appointmentService.getMyAppointments(principal.getId())));
    }

    @PostMapping
    @Operation(summary = "Book a new meeting / product demo")
    public ResponseEntity<ApiResponse<AppointmentDto.Response>> bookAppointmentRoot(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody AppointmentDto.BookRequest request) {
        AppointmentDto.Response response = appointmentService.bookAppointment(principal.getId(), request);
        return ResponseEntity.ok(ApiResponse.ok("Appointment request submitted", response));
    }

    @PostMapping("/book")
    @Operation(summary = "Book a new meeting / product demo")
    public ResponseEntity<ApiResponse<AppointmentDto.Response>> bookAppointment(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody AppointmentDto.BookRequest request) {
        AppointmentDto.Response response = appointmentService.bookAppointment(principal.getId(), request);
        return ResponseEntity.ok(ApiResponse.ok("Appointment request submitted", response));
    }

    @PutMapping("/{id}/status")
    @Operation(summary = "Update appointment status (ACCEPT, REJECT, RESCHEDULE, CANCEL, COMPLETE)")
    public ResponseEntity<ApiResponse<AppointmentDto.Response>> updateStatus(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id,
            @RequestBody AppointmentDto.StatusUpdateRequest request) {
        AppointmentDto.Response response = appointmentService.updateStatus(principal.getId(), id, request);
        return ResponseEntity.ok(ApiResponse.ok("Appointment updated", response));
    }

    @PutMapping("/{id}/confirm")
    @Operation(summary = "Confirm an appointment")
    public ResponseEntity<ApiResponse<AppointmentDto.Response>> confirmAppointment(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id,
            @RequestBody(required = false) AppointmentDto.StatusUpdateRequest request) {
        if (request == null) {
            request = new AppointmentDto.StatusUpdateRequest();
        }
        request.setStatus(AppointmentStatus.ACCEPTED);
        if (request.getMeetingLink() == null || request.getMeetingLink().isBlank()) {
            request.setMeetingLink("https://meet.google.com/vb-apt-" + id);
        }
        return ResponseEntity.ok(ApiResponse.ok("Appointment confirmed", appointmentService.updateStatus(principal.getId(), id, request)));
    }

    @PutMapping("/{id}/cancel")
    @Operation(summary = "Cancel an appointment")
    public ResponseEntity<ApiResponse<AppointmentDto.Response>> cancelAppointment(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id,
            @RequestBody(required = false) AppointmentDto.StatusUpdateRequest request) {
        if (request == null) {
            request = new AppointmentDto.StatusUpdateRequest();
        }
        request.setStatus(AppointmentStatus.CANCELLED);
        return ResponseEntity.ok(ApiResponse.ok("Appointment cancelled", appointmentService.updateStatus(principal.getId(), id, request)));
    }

    @PutMapping("/{id}/reschedule")
    @Operation(summary = "Reschedule an appointment")
    public ResponseEntity<ApiResponse<AppointmentDto.Response>> rescheduleAppointment(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id,
            @RequestBody AppointmentDto.StatusUpdateRequest request) {
        if (request.getStatus() == null) {
            request.setStatus(AppointmentStatus.RESCHEDULE_REQUESTED);
        }
        return ResponseEntity.ok(ApiResponse.ok("Appointment rescheduled", appointmentService.updateStatus(principal.getId(), id, request)));
    }

    @PutMapping("/{id}/complete")
    @Operation(summary = "Mark appointment as completed")
    public ResponseEntity<ApiResponse<AppointmentDto.Response>> completeAppointment(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long id) {
        AppointmentDto.StatusUpdateRequest request = AppointmentDto.StatusUpdateRequest.builder()
                .status(AppointmentStatus.COMPLETED)
                .build();
        return ResponseEntity.ok(ApiResponse.ok("Appointment completed", appointmentService.updateStatus(principal.getId(), id, request)));
    }
}
