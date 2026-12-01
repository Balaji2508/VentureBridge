package com.venturebridge.modules.verification;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface VerificationRequestRepository extends JpaRepository<VerificationRequest, Long> {
    List<VerificationRequest> findByUserId(Long userId);
    List<VerificationRequest> findByStartupId(Long startupId);
    Page<VerificationRequest> findByStatus(String status, Pageable pageable);
    long countByStatus(String status);
}
