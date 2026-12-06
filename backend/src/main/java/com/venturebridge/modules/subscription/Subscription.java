package com.venturebridge.modules.subscription;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.venturebridge.common.DateAudit;
import com.venturebridge.modules.startup.Startup;
import com.venturebridge.modules.user.User;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "subscriptions")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
public class Subscription extends DateAudit {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    @JsonIgnore
    private User user;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "startup_id")
    @JsonIgnore
    private Startup startup;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "plan_id", nullable = false)
    private SubscriptionPlan plan;

    @Builder.Default
    @Column(name = "billing_cycle", length = 20)
    private String billingCycle = "MONTHLY"; // MONTHLY, ANNUAL

    @Column(name = "start_date", nullable = false)
    private LocalDateTime startDate;

    @Column(name = "end_date", nullable = false)
    private LocalDateTime endDate;

    @Builder.Default
    @Column(length = 30)
    private String status = "ACTIVE"; // PENDING_PAYMENT, ACTIVE, CANCELLED, EXPIRED

    @Builder.Default
    @Column(name = "auto_renew")
    private Boolean autoRenew = true;

    @Column(name = "request_reference", length = 100)
    private String requestReference;

    @Column(name = "customer_name", length = 150)
    private String customerName;

    @Column(name = "customer_email", length = 180)
    private String customerEmail;

    @Column(name = "customer_phone", length = 30)
    private String customerPhone;

    @Column(length = 20)
    private String gstin;

    @Column(name = "requested_at")
    private LocalDateTime requestedAt;

    @JsonProperty("userId")
    public Long getUserId() {
        try {
            return user != null ? user.getId() : null;
        } catch (Exception e) {
            return null;
        }
    }

    @JsonProperty("userName")
    public String getUserName() {
        if (customerName != null && !customerName.isBlank()) return customerName;
        try {
            return (user != null && org.hibernate.Hibernate.isInitialized(user)) ? user.getFullName() : "Founder";
        } catch (Exception e) {
            return "Founder";
        }
    }

    @JsonProperty("userEmail")
    public String getUserEmail() {
        if (customerEmail != null && !customerEmail.isBlank()) return customerEmail;
        try {
            return (user != null && org.hibernate.Hibernate.isInitialized(user)) ? user.getEmail() : "";
        } catch (Exception e) {
            return "";
        }
    }

    @JsonProperty("startupId")
    public Long getStartupId() {
        try {
            return startup != null ? startup.getId() : null;
        } catch (Exception e) {
            return null;
        }
    }

    @JsonProperty("startupName")
    public String getStartupName() {
        try {
            return (startup != null && org.hibernate.Hibernate.isInitialized(startup)) ? startup.getName() : null;
        } catch (Exception e) {
            return null;
        }
    }
}
