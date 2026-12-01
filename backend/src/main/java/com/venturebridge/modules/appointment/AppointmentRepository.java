package com.venturebridge.modules.appointment;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface AppointmentRepository extends JpaRepository<Appointment, Long> {

    @Query("SELECT a FROM Appointment a WHERE a.hostUser.id = :userId OR a.attendeeUser.id = :userId ORDER BY a.startTime DESC")
    List<Appointment> findAllForUser(@Param("userId") Long userId);

    @Query("SELECT a FROM Appointment a WHERE (a.hostUser.id = :userId OR a.attendeeUser.id = :userId) AND a.status = :status ORDER BY a.startTime DESC")
    List<Appointment> findAllForUserByStatus(@Param("userId") Long userId, @Param("status") AppointmentStatus status);

    Page<Appointment> findByHostUserIdOrAttendeeUserId(Long hostId, Long attendeeId, Pageable pageable);

    long countByHostUserIdOrAttendeeUserIdAndStatus(Long hostId, Long attendeeId, AppointmentStatus status);

    long countByStatus(AppointmentStatus status);

    @Query("SELECT COUNT(a) FROM Appointment a WHERE a.hostUser.id = :userId AND a.createdAt >= :since")
    long countMonthlyAppointmentsForHost(@Param("userId") Long userId, @Param("since") LocalDateTime since);

    boolean existsByAttendeeUserIdAndHostUserIdAndStartTimeAndStatusNot(Long attendeeId, Long hostId, LocalDateTime startTime, AppointmentStatus status);

    boolean existsByStartupIdAndStatusIn(Long startupId, List<AppointmentStatus> statuses);
}
