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
}
