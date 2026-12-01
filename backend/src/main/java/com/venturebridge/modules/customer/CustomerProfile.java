package com.venturebridge.modules.customer;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.venturebridge.common.DateAudit;
import com.venturebridge.modules.user.User;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "customer_profiles")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
public class CustomerProfile extends DateAudit {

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

    @Column(name = "company_name", length = 200)
    private String companyName;

    @Column(name = "job_title", length = 150)
    private String jobTitle;

    @Column(name = "company_size", length = 50)
    private String companySize; // e.g. "50-200", "500-1000", "10000+"

    @Column(length = 100)
    private String state;

    @Column(length = 100)
    private String city;

    @Column(length = 10)
    private String pincode;

    @Column(length = 20)
    private String gstin;

    @Column(length = 150)
    private String industry;

    @Column(name = "procurement_interests", columnDefinition = "TEXT")
    private String procurementInterests;

    @Column(columnDefinition = "TEXT")
    private String bio;
}
