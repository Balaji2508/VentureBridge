package com.venturebridge.modules.customer;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface CustomerProfileRepository extends JpaRepository<CustomerProfile, Long> {
    @Query("SELECT c FROM CustomerProfile c WHERE c.user.id = :userId")
    Optional<CustomerProfile> findByUserId(@Param("userId") Long userId);

    @Query("SELECT c FROM CustomerProfile c WHERE c.user.email = :email")
    Optional<CustomerProfile> findByUserEmail(@Param("email") String email);
}
