package com.venturebridge.modules.product;

import com.fasterxml.jackson.annotation.JsonAlias;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public class ProductDto {

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class CreateRequest {
        private Long startupId;

        private Long categoryId;

        @NotBlank(message = "Product name is required.")
        private String name;

        private String tagline;

        @NotBlank(message = "Product description is required.")
        private String description;

        private String thumbnailUrl;
        private String galleryJson;
        private String pricingModel;

        @JsonAlias({"price", "startingPrice"})
        @DecimalMin(value = "0.0", inclusive = true, message = "Price must be 0 or greater.")
        private BigDecimal startingPrice;

        @DecimalMin(value = "0.0", inclusive = true, message = "Price must be 0 or greater.")
        private BigDecimal price; // Compatibility field

        @JsonAlias({"demoUrl", "demoVideoUrl"})
        private String demoVideoUrl;

        private String demoUrl; // Compatibility field

        private Boolean isActive;

        public BigDecimal getEffectivePrice() {
            if (startingPrice != null) return startingPrice;
            if (price != null) return price;
            return BigDecimal.ZERO;
        }

        public String getEffectiveDemoUrl() {
            if (demoVideoUrl != null && !demoVideoUrl.isBlank()) return demoVideoUrl;
            if (demoUrl != null && !demoUrl.isBlank()) return demoUrl;
            return null;
        }
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class Response {
        private Long id;
        private Long startupId;
        private String startupName;
        private Long founderId;
        private String founderName;
        private Long categoryId;
        private String categoryName;
        private String name;
        private String tagline;
        private String description;
        private String thumbnailUrl;
        private String galleryJson;
        private String pricingModel;
        private BigDecimal startingPrice;
        private BigDecimal price; // Alias for frontend
        private String demoVideoUrl;
        private String demoUrl; // Alias for frontend
        private Boolean isActive;
        private LocalDateTime createdAt;
    }
}
