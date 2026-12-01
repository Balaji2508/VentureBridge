package com.venturebridge.modules.founder;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface FounderProfileRepository extends JpaRepository<FounderProfile, Long> {
    @Query("SELECT f FROM FounderProfile f WHERE f.user.id = :userId")
    Optional<FounderProfile> findByUserId(@Param("userId") Long userId);

    @Query("SELECT f FROM FounderProfile f WHERE f.user.email = :email")
    Optional<FounderProfile> findByUserEmail(@Param("email") String email);
}
