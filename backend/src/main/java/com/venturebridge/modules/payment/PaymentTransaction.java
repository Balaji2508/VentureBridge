package com.venturebridge.modules.payment;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.venturebridge.modules.startup.Startup;
import com.venturebridge.modules.subscription.Subscription;
import com.venturebridge.modules.user.User;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "payment_transactions")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
public class PaymentTransaction {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @com.fasterxml.jackson.annotation.JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "subscription_id")
    private Subscription subscription;

    @com.fasterxml.jackson.annotation.JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @com.fasterxml.jackson.annotation.JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "startup_id")
    private Startup startup;

    @Column(name = "transaction_reference", nullable = false, unique = true, length = 100)
    private String transactionReference;

    @Builder.Default
    @Column(name = "payment_gateway", length = 50)
    private String paymentGateway = "RAZORPAY";

    @Column(name = "razorpay_order_id", length = 100)
    private String razorpayOrderId;

    @Column(name = "razorpay_payment_id", length = 100)
    private String razorpayPaymentId;

    @Column(name = "razorpay_signature", length = 255)
    private String razorpaySignature;

    @Column(nullable = false, precision = 15, scale = 2)
    private BigDecimal amount;

    @Builder.Default
    @Column(name = "base_amount", precision = 15, scale = 2)
    private BigDecimal baseAmount = BigDecimal.ZERO;

    @Builder.Default
    @Column(name = "tax_amount", precision = 15, scale = 2)
    private BigDecimal taxAmount = BigDecimal.ZERO;

    @Builder.Default
    @Column(length = 10)
    private String currency = "INR";

    @Builder.Default
    @Column(length = 30)
    private String status = "PENDING"; // PENDING, PAID, SUCCESS, FAILED, REFUNDED

    @Column(name = "invoice_number", length = 50)
    private String invoiceNumber;

    @Column(length = 20)
    private String gstin;

    @Column(name = "plan_code", length = 50)
    private String planCode;

    @Column(name = "billing_cycle", length = 20)
    private String billingCycle;

    @Column(name = "invoice_url", length = 500)
    private String invoiceUrl;

    @Column(name = "payment_method", length = 60)
    private String paymentMethod;

    @Column(name = "payment_reference_external", length = 120)
    private String paymentReferenceExternal;

    @Column(name = "payment_notes", columnDefinition = "TEXT")
    private String paymentNotes;

    @Column(name = "verified_by_user_id")
    private Long verifiedByUserId;

    @Column(name = "verified_by_name", length = 150)
    private String verifiedByName;

    @Column(name = "verified_at")
    private LocalDateTime verifiedAt;

    @Builder.Default
    @Column(name = "created_at")
    private LocalDateTime createdAt = LocalDateTime.now();

    // Frontend compatibility properties
    @JsonProperty("userId")
    public Long getUserId() {
        try {
            return user != null ? user.getId() : null;
        } catch (Exception e) {
            return null;
        }
    }

    @JsonProperty("subscriptionId")
    public Long getSubscriptionId() {
        try {
            return subscription != null ? subscription.getId() : null;
        } catch (Exception e) {
            return null;
        }
    }

    @JsonProperty("subscriptionStatus")
    public String getSubscriptionStatus() {
        try {
            return (subscription != null && org.hibernate.Hibernate.isInitialized(subscription))
                    ? subscription.getStatus()
                    : null;
        } catch (Exception e) {
            return null;
        }
    }

    @JsonProperty("requestReference")
    public String getRequestReference() {
        try {
            return (subscription != null && org.hibernate.Hibernate.isInitialized(subscription))
                    ? subscription.getRequestReference()
                    : razorpayOrderId;
        } catch (Exception e) {
            return razorpayOrderId;
        }
    }

    @JsonProperty("transactionId")
    public String getTransactionId() {
        return transactionReference;
    }

    @JsonProperty("amountInr")
    public BigDecimal getAmountInr() {
        return amount;
    }

    @JsonProperty("baseAmountInr")
    public BigDecimal getBaseAmountInr() {
        return baseAmount;
    }

    @JsonProperty("gstAmountInr")
    public BigDecimal getGstAmountInr() {
        return taxAmount;
    }

    @JsonProperty("gstNumber")
    public String getGstNumber() {
        return gstin != null && !gstin.isBlank() ? gstin : "29AABCV2026B1Z5";
    }

    @JsonProperty("planName")
    public String getPlanName() {
        if (planCode != null && !planCode.isBlank()) {
            return switch (planCode.toUpperCase()) {
                case "STARTER" -> "Starter Plan";
                case "PREMIUM" -> "Premium Plan";
                case "GROWTH" -> "Growth Plan";
                default -> planCode + " Plan";
            };
        }
        return subscription != null && subscription.getPlan() != null
                ? subscription.getPlan().getName()
                : "Membership Plan";
    }

    @JsonProperty("startupId")
    public Long getStartupId() {
        try {
            return startup != null ? startup.getId() : (subscription != null ? subscription.getStartupId() : null);
        } catch (Exception e) {
            return null;
        }
    }

    @JsonProperty("startupName")
    public String getStartupName() {
        try {
            if (startup != null && org.hibernate.Hibernate.isInitialized(startup)) {
                return startup.getName();
            }
            return subscription != null ? subscription.getStartupName() : null;
        } catch (Exception e) {
            return null;
        }
    }

    @JsonProperty("customerName")
    public String getCustomerName() {
        return getUserName();
    }

    @JsonProperty("customerEmail")
    public String getCustomerEmail() {
        return getUserEmail();
    }

    @JsonProperty("hasInvoice")
    public Boolean getHasInvoice() {
        return ("PAID".equalsIgnoreCase(status) || "SUCCESS".equalsIgnoreCase(status))
                && invoiceNumber != null && !invoiceNumber.isBlank();
    }

    @JsonProperty("userName")
    public String getUserName() {
        try {
            return (user != null && org.hibernate.Hibernate.isInitialized(user)) ? user.getFullName() : "Founder";
        } catch (Exception e) {
            return "Founder";
        }
    }

    @JsonProperty("userEmail")
    public String getUserEmail() {
        try {
            return (user != null && org.hibernate.Hibernate.isInitialized(user)) ? user.getEmail() : "";
        } catch (Exception e) {
            return "";
        }
    }

    @JsonProperty("date")
    public String getDate() {
        return createdAt != null ? createdAt.toString() : LocalDateTime.now().toString();
    }
}
