package com.venturebridge.modules.customer;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface EnquiryRepository extends JpaRepository<Enquiry, Long> {
    List<Enquiry> findBySenderIdOrderByCreatedAtDesc(Long senderId);
    List<Enquiry> findByStartupFounderIdOrderByCreatedAtDesc(Long founderId);
    Page<Enquiry> findByStartupFounderId(Long founderId, Pageable pageable);
    long countByStartupFounderIdAndStatus(Long founderId, String status);
}
