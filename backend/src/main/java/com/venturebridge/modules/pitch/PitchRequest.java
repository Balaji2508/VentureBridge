package com.venturebridge.modules.pitch;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.venturebridge.common.DateAudit;
import com.venturebridge.modules.startup.Startup;
import com.venturebridge.modules.user.User;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "pitch_requests")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
public class PitchRequest extends DateAudit {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "investor_id", nullable = false)
    private User investor;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "startup_id", nullable = false)
    private Startup startup;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "founder_id", nullable = false)
    private User founder;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 50)
    @Builder.Default
    private PitchRequestStatus status = PitchRequestStatus.PENDING;

    @Column(name = "investment_range", length = 100)
    private String investmentRange;

    @Column(columnDefinition = "TEXT")
    private String notes;

    @Column(name = "preferred_date")
    private LocalDateTime preferredDate;

    @Column(name = "duration_minutes")
    @Builder.Default
    private Integer durationMinutes = 30;

    @Column(name = "meeting_type", length = 100)
    @Builder.Default
    private String meetingType = "Online Pitch (Google Meet)";

    @Column(name = "meeting_link", length = 500)
    private String meetingLink;

    @Column(name = "response_notes", columnDefinition = "TEXT")
    private String responseNotes;

    @Column(name = "access_granted_at")
    private LocalDateTime accessGrantedAt;

    @Column(name = "access_revoked_at")
    private LocalDateTime accessRevokedAt;

    @Column(name = "revoked_by_user_id")
    private Long revokedByUserId;

    @Column(name = "revocation_reason", columnDefinition = "TEXT")
    private String revocationReason;
}
