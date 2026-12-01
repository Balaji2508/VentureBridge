package com.venturebridge.modules.startup;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface SavedStartupRepository extends JpaRepository<SavedStartup, Long> {
    List<SavedStartup> findByUserIdOrderByCreatedAtDesc(Long userId);
    Optional<SavedStartup> findByUserIdAndStartupId(Long userId, Long startupId);
    boolean existsByUserIdAndStartupId(Long userId, Long startupId);
    void deleteByUserIdAndStartupId(Long userId, Long startupId);
}
