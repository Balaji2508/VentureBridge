package com.venturebridge.modules.customer;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface EnquiryRepository extends JpaRepository<Enquiry, Long> {

    @Query("SELECT e FROM Enquiry e LEFT JOIN FETCH e.sender LEFT JOIN FETCH e.startup LEFT JOIN FETCH e.product WHERE e.sender.id = :senderId ORDER BY e.createdAt DESC")
    List<Enquiry> findBySenderIdOrderByCreatedAtDesc(@Param("senderId") Long senderId);

    @Query("SELECT e FROM Enquiry e LEFT JOIN FETCH e.sender LEFT JOIN FETCH e.startup LEFT JOIN FETCH e.product WHERE e.id = :id")
    Optional<Enquiry> findWithDetailsById(@Param("id") Long id);

    @Query("SELECT e FROM Enquiry e LEFT JOIN FETCH e.sender LEFT JOIN FETCH e.startup LEFT JOIN FETCH e.product WHERE e.startup.founder.id = :founderId ORDER BY e.createdAt DESC")
    List<Enquiry> findByStartupFounderIdOrderByCreatedAtDesc(@Param("founderId") Long founderId);

    Page<Enquiry> findByStartupFounderId(Long founderId, Pageable pageable);
    long countByStartupFounderIdAndStatus(Long founderId, String status);
}
