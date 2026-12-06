package com.venturebridge.modules.payment;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

@Repository
public interface PaymentTransactionRepository extends JpaRepository<PaymentTransaction, Long> {
    Optional<PaymentTransaction> findByTransactionReference(String reference);
    Optional<PaymentTransaction> findByRazorpayOrderId(String orderId);
    @Query("SELECT CASE WHEN COUNT(p) > 0 THEN true ELSE false END FROM PaymentTransaction p WHERE p.startup.id = :startupId")
    boolean existsByStartupId(@org.springframework.data.repository.query.Param("startupId") Long startupId);
    @Query("SELECT p FROM PaymentTransaction p WHERE p.user.id = :userId ORDER BY p.createdAt DESC")
    List<PaymentTransaction> findByUserIdOrderByCreatedAtDesc(@org.springframework.data.repository.query.Param("userId") Long userId);

    @Query("SELECT p FROM PaymentTransaction p LEFT JOIN FETCH p.startup LEFT JOIN FETCH p.subscription LEFT JOIN FETCH p.user WHERE p.user.id = :userId ORDER BY p.id DESC")
    List<PaymentTransaction> findByUserIdOrderByIdDesc(@org.springframework.data.repository.query.Param("userId") Long userId);

    @Query("SELECT p FROM PaymentTransaction p LEFT JOIN FETCH p.startup LEFT JOIN FETCH p.subscription LEFT JOIN FETCH p.user WHERE p.user.id = :userId AND p.startup.id = :startupId ORDER BY p.id DESC")
    List<PaymentTransaction> findByUserIdAndStartupIdOrderByIdDesc(@org.springframework.data.repository.query.Param("userId") Long userId, @org.springframework.data.repository.query.Param("startupId") Long startupId);

    @Query("SELECT p FROM PaymentTransaction p LEFT JOIN FETCH p.user LEFT JOIN FETCH p.startup LEFT JOIN FETCH p.subscription s LEFT JOIN FETCH s.plan ORDER BY p.id DESC")
    List<PaymentTransaction> findAllWithDetailsOrderByIdDesc();

    @Query("SELECT p FROM PaymentTransaction p LEFT JOIN FETCH p.user LEFT JOIN FETCH p.startup LEFT JOIN FETCH p.subscription s LEFT JOIN FETCH s.plan WHERE UPPER(p.status) = UPPER(:status) ORDER BY p.id DESC")
    List<PaymentTransaction> findByStatusWithDetailsOrderByIdDesc(@org.springframework.data.repository.query.Param("status") String status);

    @Query("SELECT p FROM PaymentTransaction p WHERE p.subscription.id = :subscriptionId ORDER BY p.id DESC")
    List<PaymentTransaction> findBySubscriptionIdOrderByIdDesc(@org.springframework.data.repository.query.Param("subscriptionId") Long subscriptionId);

    default Optional<PaymentTransaction> findTopBySubscriptionIdOrderByIdDesc(Long subscriptionId) {
        return findBySubscriptionIdOrderByIdDesc(subscriptionId).stream().findFirst();
    }

    Page<PaymentTransaction> findAllByOrderByCreatedAtDesc(Pageable pageable);
    Page<PaymentTransaction> findAllByOrderByIdDesc(Pageable pageable);

    @Query("SELECT COALESCE(SUM(p.amount), 0) FROM PaymentTransaction p WHERE UPPER(p.status) IN ('PAID', 'SUCCESS')")
    BigDecimal sumTotalSuccessfulPayments();
}
