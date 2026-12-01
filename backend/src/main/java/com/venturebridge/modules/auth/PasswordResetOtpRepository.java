package com.venturebridge.modules.auth;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.Optional;

@Repository
public interface PasswordResetOtpRepository extends JpaRepository<PasswordResetOtp, Long> {

    Optional<PasswordResetOtp> findFirstByUserIdAndInvalidatedFalseAndUsedAtIsNullAndVerifiedAtIsNullOrderByIdDesc(Long userId);

    Optional<PasswordResetOtp> findFirstByUserIdAndVerifiedAtIsNotNullAndUsedAtIsNullAndResetTokenHashIsNotNullOrderByIdDesc(Long userId);

    Optional<PasswordResetOtp> findFirstByUserIdOrderByIdDesc(Long userId);

    long countByUserIdAndCreatedAtAfter(Long userId, LocalDateTime since);

    @Modifying
    @Query("UPDATE PasswordResetOtp o SET o.invalidated = true WHERE o.user.id = :userId AND o.invalidated = false AND o.usedAt IS NULL")
    void invalidateAllActiveForUser(@Param("userId") Long userId);
}
