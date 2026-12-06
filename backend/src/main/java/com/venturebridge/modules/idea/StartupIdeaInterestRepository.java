package com.venturebridge.modules.idea;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface StartupIdeaInterestRepository extends JpaRepository<StartupIdeaInterest, Long> {

    boolean existsByIdeaIdAndInvestorId(Long ideaId, Long investorId);

    Optional<StartupIdeaInterest> findByIdeaIdAndInvestorId(Long ideaId, Long investorId);

    long countByIdeaId(Long ideaId);

    List<StartupIdeaInterest> findByInvestorIdOrderByCreatedAtDesc(Long investorId);
}
