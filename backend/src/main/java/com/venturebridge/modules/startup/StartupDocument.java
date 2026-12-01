package com.venturebridge.modules.startup;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "startup_documents")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class StartupDocument {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "startup_id", nullable = false)
    private Startup startup;

    @Column(nullable = false, length = 200)
    private String title;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(name = "document_type", nullable = false, length = 50)
    private String documentType; // PITCH_DECK, FINANCIAL_MODEL, CAP_TABLE, CERTIFICATE

    @Column(name = "file_path", nullable = false, length = 500)
    private String filePath;

    @Column(name = "original_filename", length = 255)
    private String originalFilename;

    @Column(name = "content_type", length = 100)
    private String contentType;

    @Builder.Default
    @Column(name = "file_size")
    private Long fileSize = 0L;

    @Builder.Default
    @Column(name = "version_number")
    private Integer versionNumber = 1;

    @Builder.Default
    @Column(name = "is_active")
    private Boolean isActive = true;

    @Builder.Default
    @Column(name = "is_private")
    private Boolean isPrivate = true;

    @Column(name = "archived_at")
    private LocalDateTime archivedAt;

    @Column(name = "uploaded_by_user_id")
    private Long uploadedByUserId;

    @Builder.Default
    @Column(name = "storage_provider", length = 30)
    private String storageProvider = "LOCAL_PRIVATE";

    @Column(name = "storage_bucket", length = 120)
    private String storageBucket;

    @Column(name = "storage_object_path", length = 500)
    private String storageObjectPath;

    @Column(name = "sha256_checksum", length = 64)
    private String sha256Checksum;

    @Builder.Default
    @Column(name = "created_at")
    private LocalDateTime createdAt = LocalDateTime.now();

    @Builder.Default
    @Column(name = "updated_at")
    private LocalDateTime updatedAt = LocalDateTime.now();
}
