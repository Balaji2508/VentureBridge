package com.venturebridge.modules.startup;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface PitchDeckAccessLogRepository extends JpaRepository<PitchDeckAccessLog, Long> {
    @EntityGraph(attributePaths = {"actor", "startup"})
    List<PitchDeckAccessLog> findTop100ByStartupIdOrderByCreatedAtDescIdDesc(Long startupId);
}
