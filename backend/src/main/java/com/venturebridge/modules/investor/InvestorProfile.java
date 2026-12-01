package com.venturebridge.modules.investor;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.venturebridge.common.DateAudit;
import com.venturebridge.modules.user.User;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;

@Entity
@Table(name = "investor_profiles")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
public class InvestorProfile extends DateAudit {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false, unique = true)
    @com.fasterxml.jackson.annotation.JsonIgnore
    private User user;

    @com.fasterxml.jackson.annotation.JsonProperty("userId")
    public Long getUserId() {
        return user != null ? user.getId() : null;
    }

    @com.fasterxml.jackson.annotation.JsonProperty("userName")
    public String getUserName() {
        return (user != null && org.hibernate.Hibernate.isInitialized(user)) ? user.getFullName() : null;
    }

    @com.fasterxml.jackson.annotation.JsonProperty("userEmail")
    public String getUserEmail() {
        return (user != null && org.hibernate.Hibernate.isInitialized(user)) ? user.getEmail() : null;
    }

    @Column(name = "firm_name", length = 200)
    private String firmName;

    @Column(name = "firm_website")
    private String firmWebsite;

    @Column(length = 100)
    private String state;

    @Column(length = 100)
    private String city;

    @Column(length = 10)
    private String pincode;

    @Column(length = 20)
    private String gstin;

    @Builder.Default
    @Column(name = "investment_range_min", precision = 15, scale = 2)
    private BigDecimal investmentRangeMin = new BigDecimal("2500000.00"); // ₹25 Lakhs

    @Builder.Default
    @Column(name = "investment_range_max", precision = 15, scale = 2)
    private BigDecimal investmentRangeMax = new BigDecimal("50000000.00"); // ₹5 Crores

    @Column(name = "preferred_stages")
    private String preferredStages; // e.g. "Pre-Seed, Seed, Series A"

    @Column(name = "target_industries", length = 500)
    private String targetIndustries; // e.g. "FinTech, AI & DeepTech, HealthTech"

    @Builder.Default
    @Column(precision = 18, scale = 2)
    private BigDecimal aum = BigDecimal.ZERO;

    @Column(columnDefinition = "TEXT")
    private String bio;
}
