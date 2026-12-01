package com.venturebridge.modules.product;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.venturebridge.common.DateAudit;
import com.venturebridge.modules.startup.Category;
import com.venturebridge.modules.startup.Startup;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;

@Entity
@Table(name = "products")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
public class Product extends DateAudit {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "startup_id", nullable = false)
    @JsonIgnoreProperties({"hibernateLazyInitializer", "handler", "founder"})
    private Startup startup;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "category_id")
    private Category category;

    @Column(nullable = false, length = 200)
    private String name;

    private String tagline;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(name = "thumbnail_url", length = 500)
    private String thumbnailUrl;

    @Column(name = "gallery_json", columnDefinition = "TEXT")
    private String galleryJson; // JSON array of image URLs

    @Builder.Default
    @Column(name = "pricing_model", length = 50)
    private String pricingModel = "Subscription";

    @Builder.Default
    @Column(name = "starting_price", precision = 10, scale = 2)
    private BigDecimal startingPrice = BigDecimal.ZERO;

    @Column(name = "demo_video_url")
    private String demoVideoUrl;

    @Builder.Default
    @Column(name = "is_active")
    private Boolean isActive = true;
}
