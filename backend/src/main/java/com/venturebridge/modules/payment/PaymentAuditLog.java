package com.venturebridge.modules.payment;

import com.venturebridge.modules.subscription.Subscription;
import com.venturebridge.modules.user.User;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "payment_audit_logs")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PaymentAuditLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "payment_transaction_id", nullable = false)
    @com.fasterxml.jackson.annotation.JsonIgnore
    private PaymentTransaction paymentTransaction;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "subscription_id")
    @com.fasterxml.jackson.annotation.JsonIgnore
    private Subscription subscription;

    @Column(nullable = false, length = 80)
    private String action;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "actor_user_id")
    @com.fasterxml.jackson.annotation.JsonIgnore
    private User actorUser;

    @Column(name = "actor_name", length = 150)
    private String actorName;

    @Column(columnDefinition = "TEXT")
    private String details;

    @Builder.Default
    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    @com.fasterxml.jackson.annotation.JsonProperty("paymentTransactionId")
    public Long getPaymentTransactionId() {
        return paymentTransaction != null ? paymentTransaction.getId() : null;
    }

    @com.fasterxml.jackson.annotation.JsonProperty("subscriptionId")
    public Long getSubscriptionId() {
        return subscription != null ? subscription.getId() : null;
    }

    @com.fasterxml.jackson.annotation.JsonProperty("actorUserId")
    public Long getActorUserId() {
        return actorUser != null ? actorUser.getId() : null;
    }
}
