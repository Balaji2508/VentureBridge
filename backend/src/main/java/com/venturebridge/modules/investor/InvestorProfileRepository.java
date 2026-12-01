package com.venturebridge.modules.investor;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface InvestorProfileRepository extends JpaRepository<InvestorProfile, Long> {
    @Query("SELECT i FROM InvestorProfile i WHERE i.user.id = :userId")
    Optional<InvestorProfile> findByUserId(@Param("userId") Long userId);

    @Query("SELECT i FROM InvestorProfile i WHERE i.user.email = :email")
    Optional<InvestorProfile> findByUserEmail(@Param("email") String email);

    Page<InvestorProfile> findByTargetIndustriesContainingIgnoreCase(String industry, Pageable pageable);
    Page<InvestorProfile> findByCityIgnoreCase(String city, Pageable pageable);
    Page<InvestorProfile> findByFirmNameContainingIgnoreCase(String firmName, Pageable pageable);
}
