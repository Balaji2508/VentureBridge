package com.venturebridge.modules.customer;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.venturebridge.common.DateAudit;
import com.venturebridge.modules.product.Product;
import com.venturebridge.modules.startup.Startup;
import com.venturebridge.modules.user.User;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "enquiries")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
public class Enquiry extends DateAudit {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "sender_id", nullable = false)
    @com.fasterxml.jackson.annotation.JsonIgnore
    private User sender;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "product_id")
    @com.fasterxml.jackson.annotation.JsonIgnore
    private Product product;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "startup_id", nullable = false)
    @com.fasterxml.jackson.annotation.JsonIgnore
    private Startup startup;

    @Column(length = 200)
    private String subject;

    @Column(columnDefinition = "TEXT", nullable = false)
    private String message;

    @Column(name = "contact_email", length = 180)
    private String contactEmail;

    @Column(length = 30)
    private String phone;

    @Builder.Default
    @Column(length = 30)
    private String status = "NEW"; // NEW, IN_PROGRESS, REPLIED, RESOLVED, CLOSED

    @com.fasterxml.jackson.annotation.JsonProperty("customerId")
    public Long getCustomerId() {
        return sender != null ? sender.getId() : null;
    }

    @com.fasterxml.jackson.annotation.JsonProperty("customerName")
    public String getCustomerName() {
        return (sender != null && org.hibernate.Hibernate.isInitialized(sender)) ? sender.getFullName() : "Enterprise Customer";
    }

    @com.fasterxml.jackson.annotation.JsonProperty("customerEmail")
    public String getCustomerEmail() {
        if (contactEmail != null && !contactEmail.isBlank()) return contactEmail;
        return (sender != null && org.hibernate.Hibernate.isInitialized(sender)) ? sender.getEmail() : "";
    }

    @com.fasterxml.jackson.annotation.JsonProperty("productId")
    public Long getProductIdValue() {
        return product != null ? product.getId() : null;
    }

    @com.fasterxml.jackson.annotation.JsonProperty("productName")
    public String getProductName() {
        return (product != null && org.hibernate.Hibernate.isInitialized(product)) ? product.getName() : null;
    }

    @com.fasterxml.jackson.annotation.JsonProperty("startupId")
    public Long getStartupIdValue() {
        return startup != null ? startup.getId() : null;
    }

    @com.fasterxml.jackson.annotation.JsonProperty("startupName")
    public String getStartupName() {
        return (startup != null && org.hibernate.Hibernate.isInitialized(startup)) ? startup.getName() : "Startup Vendor";
    }
}
