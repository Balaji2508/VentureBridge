package com.venturebridge.modules.admin;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.venturebridge.common.DateAudit;
import com.venturebridge.modules.startup.Startup;
import com.venturebridge.modules.user.User;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.Hibernate;

@Entity
@Table(name = "reports")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
public class Report extends DateAudit {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "reporter_id", nullable = false)
    @JsonIgnore
    private User reporter;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "reported_user_id")
    @JsonIgnore
    private User reportedUser;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "reported_startup_id")
    @JsonIgnore
    private Startup reportedStartup;

    @Column(name = "reference_id", length = 50)
    private String referenceId;

    @Builder.Default
    @Column(length = 60)
    private String category = "COMPLAINT";

    @Column(nullable = false, length = 150)
    private String reason;

    @Column(columnDefinition = "TEXT")
    private String details;

    @Builder.Default
    @Column(length = 30)
    private String status = "OPEN"; // OPEN, IN_PROGRESS, RESOLVED, DISMISSED

    @Column(name = "admin_notes", columnDefinition = "TEXT")
    private String adminNotes;

    @Column(name = "admin_response", columnDefinition = "TEXT")
    private String adminResponse;

    @JsonProperty("reporterName")
    public String getReporterName() {
        return (reporter != null && Hibernate.isInitialized(reporter)) ? reporter.getFullName() : "Anonymous";
    }

    @JsonProperty("reporterEmail")
    public String getReporterEmail() {
        return (reporter != null && Hibernate.isInitialized(reporter)) ? reporter.getEmail() : "";
    }

    @JsonProperty("reporterRole")
    public String getReporterRole() {
        return (reporter != null && Hibernate.isInitialized(reporter) && reporter.getPrimaryRole() != null)
                ? reporter.getPrimaryRole().replace("ROLE_", "")
                : "USER";
    }

    @JsonProperty("targetEntity")
    public String getTargetEntity() {
        if (reportedStartup != null && Hibernate.isInitialized(reportedStartup)) return reportedStartup.getName();
        if (reportedUser != null && Hibernate.isInitialized(reportedUser)) return reportedUser.getFullName();
        return "Platform Entity";
    }
}
