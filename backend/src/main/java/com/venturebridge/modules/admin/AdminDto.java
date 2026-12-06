package com.venturebridge.modules.admin;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

public class AdminDto {

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class PlatformStats {
        private long totalUsers;
        private long totalFounders;
        private long totalInvestors;
        private long totalCustomers;
        private long totalStartups;
        private long verifiedStartups;
        private long featuredStartups;
        private long totalProducts;
        private long totalAppointments;
        private long pendingVerifications;
        private long openReports;
        private long activeSubscriptions;
        private long totalPitchRequests;
        private long totalEnquiries;
        private BigDecimal totalRevenue;

        @JsonProperty("totalRevenueInr")
        public BigDecimal getTotalRevenueInr() {
            return totalRevenue != null ? totalRevenue : BigDecimal.ZERO;
        }
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class UserStatusUpdate {
        private Boolean isActive;
        private Boolean isVerified;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class StartupModerationUpdate {
        private Boolean isVerified;
        private Boolean isFeatured;
        private Boolean isPublished;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class UserUpdateRequest {
        private String firstName;
        private String lastName;
        private String phone;
        private String state;
        private String city;
        private String pincode;
        private String businessAddress;
        private String gstin;
        private Boolean isActive;
        private Boolean isVerified;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class UserDetailResponse {
        private com.venturebridge.modules.user.User user;
        private java.util.List<com.venturebridge.modules.startup.StartupDto.Response> startups;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ManualPaymentConfirmRequest {
        private String paymentMethod;
        private String paymentReference;
        private String notes;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class PaymentStatusUpdateRequest {
        private String status; // FAILED or REFUNDED
        private String notes;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class SubscriptionStatusUpdateRequest {
        private String status; // RENEW, CANCELLED, EXPIRED
    }
}
