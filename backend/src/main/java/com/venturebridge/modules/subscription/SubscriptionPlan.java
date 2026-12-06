package com.venturebridge.modules.subscription;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

@Entity
@Table(name = "subscription_plans")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SubscriptionPlan {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 50)
    private String name;

    @Column(nullable = false, unique = true, length = 50)
    private String code; // STARTER, GROWTH, PREMIUM

    @Builder.Default
    @Column(name = "price_monthly", precision = 10, scale = 2)
    private BigDecimal priceMonthly = BigDecimal.ZERO;

    @Builder.Default
    @Column(name = "price_annual", precision = 10, scale = 2)
    private BigDecimal priceAnnual = BigDecimal.ZERO;

    @Builder.Default
    @Column(name = "max_startups")
    private Integer maxStartups = 1;

    @Builder.Default
    @Column(name = "max_appointments_per_month")
    private Integer maxAppointmentsPerMonth = 5;

    @Builder.Default
    @Column(name = "customer_discovery_enabled")
    private Boolean customerDiscoveryEnabled = false;

    @Builder.Default
    @Column(name = "analytics_enabled")
    private Boolean analyticsEnabled = false;

    @Builder.Default
    @Column(name = "is_active")
    private Boolean isActive = true;

    @Builder.Default
    @Column(name = "created_at")
    private LocalDateTime createdAt = LocalDateTime.now();

    // Frontend compatibility properties
    @JsonProperty("priceInr")
    public Double getPriceInr() {
        return priceMonthly != null ? priceMonthly.doubleValue() : 0.0;
    }

    @JsonProperty("description")
    public String getDescription() {
        if ("STARTER".equalsIgnoreCase(code)) {
            return "Essential Indian startup presence, angel investor discovery, and basic verification.";
        } else if ("GROWTH".equalsIgnoreCase(code)) {
            return "Structured startup idea submission, direct investor meetings, and customer discovery.";
        } else {
            return "Complete enterprise syndicated fundraising, dedicated meetings, and priority account review.";
        }
    }

    @JsonProperty("features")
    public List<String> getFeatures() {
        if ("STARTER".equalsIgnoreCase(code)) {
            return Arrays.asList(
                    "Up to 1 Startup Profile",
                    "5 Investor Meetings / Month",
                    "Basic MCA Verification Screening",
                    "Enterprise Customer Enquiries",
                    "Standard Support"
            );
        } else if ("GROWTH".equalsIgnoreCase(code)) {
            return Arrays.asList(
                    "Up to 3 Startup Profiles",
                    "20 Investor Meetings / Month",
                    "Priority MCA & DPIIT Verification",
                    "Structured Startup Idea & Profile",
                    "Direct Accredited Investor Meetings",
                    "Product Marketplace Showcase",
                    "Priority Support"
            );
        } else {
            return Arrays.asList(
                    "Unlimited Startup Profiles",
                    "Unlimited Investor Meetings",
                    "Fast-Track 24-hr Statutory Verification",
                    "Full Diligence Profile & Analytics",
                    "Featured Deal Room Placement",
                    "Dedicated Venture Partner Support",
                    "Custom Tax Invoice & GST Reporting"
            );
        }
    }

    @JsonProperty("directInvestorMessaging")
    public Boolean getDirectInvestorMessaging() {
        return !"STARTER".equalsIgnoreCase(code);
    }

    @JsonProperty("featuredListing")
    public Boolean getFeaturedListing() {
        return "PREMIUM".equalsIgnoreCase(code);
    }

    @JsonProperty("maxProductsPerStartup")
    public Integer getMaxProductsPerStartup() {
        return "STARTER".equalsIgnoreCase(code) ? 3 : ("GROWTH".equalsIgnoreCase(code) ? 10 : 50);
    }
}
