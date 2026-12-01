package com.venturebridge.modules.payment;

import com.fasterxml.jackson.annotation.JsonAlias;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public class PaymentDto {

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class OrderRequest {
        private String planCode;
        private Long planId;
        private Long startupId;
        private String billingCycle; // MONTHLY or ANNUAL
        private String gstin;        // Optional Indian GSTIN
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class OrderResponse {
        private String orderId;
        private Long amount; // in paise (for frontend)
        private Long amountInPaise;
        private Long subscriptionPlanId;
        private Long startupId;
        private String startupName;
        private BigDecimal baseAmount;
        private BigDecimal taxAmount;
        private BigDecimal totalAmount;
        private String currency; // "INR"
        private String keyId;
        private String planName;
        private String billingCycle;
        private String transactionReference;
        private String gstin;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class VerifyRequest {
        @JsonAlias({"orderId", "razorpayOrderId", "razorpay_order_id"})
        private String orderId;
        private String razorpayOrderId;

        @JsonAlias({"paymentId", "razorpayPaymentId", "razorpay_payment_id"})
        private String paymentId;
        private String razorpayPaymentId;

        @JsonAlias({"signature", "razorpaySignature", "razorpay_signature"})
        private String signature;
        private String razorpaySignature;

        private String planCode;
        private Long subscriptionPlanId;
        private Long planId;
        private Long startupId;
        private String billingCycle;
        private String gstin;

        public String getEffectiveOrderId() {
            if (orderId != null && !orderId.isBlank()) return orderId;
            return razorpayOrderId;
        }

        public String getEffectivePaymentId() {
            if (paymentId != null && !paymentId.isBlank()) return paymentId;
            return razorpayPaymentId;
        }

        public String getEffectiveSignature() {
            if (signature != null && !signature.isBlank()) return signature;
            return razorpaySignature;
        }

        public Long getEffectivePlanId() {
            if (subscriptionPlanId != null) return subscriptionPlanId;
            return planId;
        }
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class ReceiptResponse {
        private String invoiceNumber;
        private String transactionReference;
        private String razorpayOrderId;
        private String razorpayPaymentId;
        private LocalDateTime paymentDate;
        private String userName;
        private String userEmail;
        private String userPhone;
        private String businessAddress;
        private String city;
        private String state;
        private String pincode;
        private String userGstin;
        private String platformGstin;
        private String planName;
        private Long startupId;
        private String startupName;
        private String billingCycle;
        private BigDecimal baseAmount;
        private BigDecimal taxAmount;
        private BigDecimal totalAmount;
        private String currency;
        private String status;
    }
}
