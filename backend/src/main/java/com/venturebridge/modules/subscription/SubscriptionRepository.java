package com.venturebridge.modules.subscription;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface SubscriptionRepository extends JpaRepository<Subscription, Long> {
    @Query("SELECT s FROM Subscription s LEFT JOIN FETCH s.startup WHERE s.user.id = :userId AND s.status = :status ORDER BY s.id DESC")
    List<Subscription> findByUserIdAndStatusOrderByCreatedAtDesc(@Param("userId") Long userId, @Param("status") String status);

    default Optional<Subscription> findTopByUserIdAndStatusOrderByCreatedAtDesc(Long userId, String status) {
        return findByUserIdAndStatusOrderByCreatedAtDesc(userId, status).stream().findFirst();
    }

    @Query("SELECT s FROM Subscription s LEFT JOIN FETCH s.startup WHERE s.user.id = :userId AND s.startup.id = :startupId AND s.status = :status ORDER BY s.id DESC")
    List<Subscription> findByUserIdAndStartupIdAndStatusOrderByIdDesc(@Param("userId") Long userId, @Param("startupId") Long startupId, @Param("status") String status);

    default Optional<Subscription> findTopByUserIdAndStartupIdAndStatusOrderByIdDesc(Long userId, Long startupId, String status) {
        return findByUserIdAndStartupIdAndStatusOrderByIdDesc(userId, startupId, status).stream().findFirst();
    }

    @Query("SELECT s FROM Subscription s LEFT JOIN FETCH s.startup WHERE s.user.id = :userId ORDER BY s.id DESC")
    List<Subscription> findByUserIdOrderByCreatedAtDesc(@Param("userId") Long userId);

    @Query("SELECT s FROM Subscription s LEFT JOIN FETCH s.startup WHERE s.user.id = :userId ORDER BY s.id DESC")
    List<Subscription> findByUserIdOrderByIdDesc(@Param("userId") Long userId);

    @Query("SELECT s FROM Subscription s LEFT JOIN FETCH s.startup WHERE s.user.id = :userId AND s.startup.id = :startupId ORDER BY s.id DESC")
    List<Subscription> findByUserIdAndStartupIdOrderByIdDesc(@Param("userId") Long userId, @Param("startupId") Long startupId);

    @Query("SELECT CASE WHEN COUNT(s) > 0 THEN true ELSE false END FROM Subscription s WHERE s.startup.id = :startupId AND s.status = :status")
    boolean existsByStartupIdAndStatus(@Param("startupId") Long startupId, @Param("status") String status);

    @Query("SELECT s FROM Subscription s LEFT JOIN FETCH s.user LEFT JOIN FETCH s.startup LEFT JOIN FETCH s.plan ORDER BY s.id DESC")
    List<Subscription> findAllWithDetailsOrderByIdDesc();

    Optional<Subscription> findByRequestReference(String requestReference);

    @Query("SELECT COUNT(s) FROM Subscription s WHERE s.status = 'ACTIVE' AND s.plan.code != 'STARTER'")
    long countActivePaidSubscriptions();
}
