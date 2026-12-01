package com.venturebridge.modules.admin;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ReportRepository extends JpaRepository<Report, Long> {
    Page<Report> findByStatus(String status, Pageable pageable);

    @EntityGraph(attributePaths = {"reporter", "reportedUser", "reportedStartup"})
    List<Report> findByReporterIdOrderByCreatedAtDesc(Long reporterId);

    @EntityGraph(attributePaths = {"reporter", "reportedUser", "reportedStartup"})
    List<Report> findAllByOrderByCreatedAtDesc();

    @EntityGraph(attributePaths = {"reporter", "reportedUser", "reportedStartup"})
    Optional<Report> findWithDetailsById(Long id);

    long countByStatus(String status);
}
