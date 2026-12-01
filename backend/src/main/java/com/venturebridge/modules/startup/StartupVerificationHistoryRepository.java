package com.venturebridge.modules.startup;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface StartupVerificationHistoryRepository extends JpaRepository<StartupVerificationHistory, Long> {
    @Query("SELECT h FROM StartupVerificationHistory h WHERE h.startup.id = :startupId ORDER BY h.createdAt DESC")
    List<StartupVerificationHistory> findByStartupIdOrderByCreatedAtDesc(@Param("startupId") Long startupId);
}
