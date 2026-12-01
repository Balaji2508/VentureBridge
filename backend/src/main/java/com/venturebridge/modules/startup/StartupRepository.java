package com.venturebridge.modules.startup;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface StartupRepository extends JpaRepository<Startup, Long>, JpaSpecificationExecutor<Startup> {
    Optional<Startup> findBySlug(String slug);
    List<Startup> findByFounderId(Long founderId);
    List<Startup> findByFounderIdAndStatusNot(Long founderId, String excludedStatus);
    Page<Startup> findByIsPublishedTrue(Pageable pageable);
    Page<Startup> findByIsPublishedTrueAndStatus(String status, Pageable pageable);
    Page<Startup> findByIsPublishedTrueAndVerificationStatus(String verificationStatus, Pageable pageable);
    Page<Startup> findByIsFeaturedTrueAndIsPublishedTrue(Pageable pageable);
    Page<Startup> findByIsFeaturedTrueAndIsPublishedTrueAndStatus(String status, Pageable pageable);
    Page<Startup> findByIndustryAndIsPublishedTrue(String industry, Pageable pageable);
    Page<Startup> findByIndustryAndIsPublishedTrueAndStatus(String industry, String status, Pageable pageable);
    Page<Startup> findByFundingStageAndIsPublishedTrue(String fundingStage, Pageable pageable);
    Page<Startup> findByFundingStageAndIsPublishedTrueAndStatus(String fundingStage, String status, Pageable pageable);
    Page<Startup> findByCityAndIsPublishedTrue(String city, Pageable pageable);
    Page<Startup> findByCityAndIsPublishedTrueAndStatus(String city, String status, Pageable pageable);
    List<Startup> findByVerificationStatusOrderByCreatedAtDesc(String verificationStatus);
    List<Startup> findByVerificationStatusInOrderByCreatedAtDesc(List<String> statuses);
    List<Startup> findAllByOrderByCreatedAtDesc();
    Boolean existsByCinLlpin(String cinLlpin);
    Boolean existsByCinLlpinAndIdNot(String cinLlpin, Long id);
    Boolean existsByCompanyPan(String companyPan);
    Boolean existsByCompanyPanAndIdNot(String companyPan, Long id);
    long countByFounderId(Long founderId);
    long countByFounderIdAndStatusNot(Long founderId, String excludedStatus);
    long countByIsVerifiedTrue();
    long countByIsFeaturedTrue();
    long countByVerificationStatus(String verificationStatus);
}
