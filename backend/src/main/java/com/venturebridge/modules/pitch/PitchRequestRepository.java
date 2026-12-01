package com.venturebridge.modules.pitch;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface PitchRequestRepository extends JpaRepository<PitchRequest, Long> {
    List<PitchRequest> findByFounderIdOrderByCreatedAtDesc(Long founderId);
    List<PitchRequest> findByInvestorIdOrderByCreatedAtDesc(Long investorId);
    List<PitchRequest> findByStartupIdOrderByCreatedAtDesc(Long startupId);
    long countByFounderIdAndStatus(Long founderId, PitchRequestStatus status);
    boolean existsByInvestorIdAndStartupIdAndStatusIn(Long investorId, Long startupId, List<PitchRequestStatus> statuses);
    boolean existsByStartupIdAndStatusIn(Long startupId, List<PitchRequestStatus> statuses);
}
