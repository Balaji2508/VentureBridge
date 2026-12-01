package com.venturebridge.modules.startup;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface StartupDocumentRepository extends JpaRepository<StartupDocument, Long> {
    List<StartupDocument> findByStartupId(Long startupId);
    List<StartupDocument> findByStartupIdAndIsPrivateFalse(Long startupId);
    List<StartupDocument> findByStartupIdAndDocumentTypeOrderByVersionNumberDescCreatedAtDesc(Long startupId, String documentType);
    List<StartupDocument> findByStartupIdAndDocumentTypeAndIsActiveTrueOrderByVersionNumberDesc(Long startupId, String documentType);
}
