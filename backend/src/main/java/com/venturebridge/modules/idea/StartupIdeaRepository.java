package com.venturebridge.modules.idea;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface StartupIdeaRepository extends JpaRepository<StartupIdea, Long> {

    List<StartupIdea> findByFounderIdOrderByUpdatedAtDesc(Long founderId);

    List<StartupIdea> findBySubmissionStatusOrderBySubmittedAtDescCreatedAtDesc(IdeaSubmissionStatus status);

    List<StartupIdea> findAllByOrderByUpdatedAtDesc();

    long countBySubmissionStatus(IdeaSubmissionStatus status);
}
