package com.venturebridge.modules.startup;

import com.venturebridge.modules.user.User;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "pitch_deck_access_logs")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PitchDeckAccessLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "document_id")
    private Long documentId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "startup_id", nullable = false)
    private Startup startup;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "actor_user_id", nullable = false)
    private User actor;

    @Column(name = "actor_role", nullable = false, length = 40)
    private String actorRole;

    @Column(nullable = false, length = 50)
    private String action; // UPLOAD, REPLACE, PREVIEW, DOWNLOAD, ACCESS_GRANTED, ACCESS_REVOKED, ACCESS_DENIED, ARCHIVE, DELETE, ACTIVATE

    @Column(nullable = false, length = 20)
    private String outcome; // ALLOWED, DENIED

    @Column(columnDefinition = "TEXT")
    private String details;

    @Builder.Default
    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt = LocalDateTime.now();
}
