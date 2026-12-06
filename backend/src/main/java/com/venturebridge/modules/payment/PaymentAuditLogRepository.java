package com.venturebridge.modules.payment;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface PaymentAuditLogRepository extends JpaRepository<PaymentAuditLog, Long> {
    List<PaymentAuditLog> findTop100ByOrderByCreatedAtDesc();

    @Query("SELECT l FROM PaymentAuditLog l WHERE l.paymentTransaction.id = :txId ORDER BY l.createdAt DESC")
    List<PaymentAuditLog> findByPaymentTransactionIdOrderByCreatedAtDesc(@Param("txId") Long txId);
}
