package com.kalasetu.api.entity;

import com.kalasetu.api.enums.CraftCategory;
import com.kalasetu.api.enums.LanguageCode;
import com.kalasetu.api.enums.ProductStatus;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(
        name = "products",
        indexes = {
                @Index(name = "idx_products_category_pub", columnList = "category, published"),
                @Index(name = "idx_products_artisan", columnList = "artisan_id")
        }
)
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Product {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 64)
    private String sku;

    @ManyToOne(optional = false)
    @JoinColumn(name = "artisan_id", nullable = false)
    private Artisan artisan;

    @Column(name = "artisan_name", nullable = false, length = 120)
    private String artisanName;

    @Column(nullable = false, length = 120)
    private String cluster;

    @Column(nullable = false, length = 80)
    @Builder.Default
    private String state = "India";

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private CraftCategory category;

    @Column(name = "image_url", nullable = false, columnDefinition = "MEDIUMTEXT")
    private String imageUrl;

    @Column(name = "original_image_url", columnDefinition = "MEDIUMTEXT")
    private String originalImageUrl;

    @Column(name = "title_en", nullable = false, length = 200)
    private String titleEn;

    @Column(name = "title_hi", nullable = false, length = 200)
    private String titleHi;

    @Column(name = "description_en", columnDefinition = "TEXT")
    private String descriptionEn;

    @Column(name = "description_hi", columnDefinition = "TEXT")
    private String descriptionHi;

    @Column(name = "bullets_en_json", columnDefinition = "TEXT")
    private String bulletsEnJson;

    @Column(name = "bullets_hi_json", columnDefinition = "TEXT")
    private String bulletsHiJson;

    @Column(name = "tags_json", columnDefinition = "TEXT")
    private String tagsJson;

    @Column(name = "materials_json", columnDefinition = "TEXT")
    private String materialsJson;

    @Column(length = 64)
    @Builder.Default
    private String color = "Natural";

    @Column(length = 120)
    private String dimensions;

    @Column(length = 64)
    private String weight;

    @Column(name = "production_days", nullable = false)
    @Builder.Default
    private int productionDays = 10;

    @Column(name = "hsn_code", length = 120)
    private String hsnCode;

    @Column(name = "gem_category", length = 255)
    private String gemCategory;

    @Column(name = "raw_material_cost", nullable = false, precision = 10, scale = 2)
    @Builder.Default
    private BigDecimal rawMaterialCost = BigDecimal.ZERO;

    @Column(name = "labor_hours", nullable = false, precision = 6, scale = 2)
    @Builder.Default
    private BigDecimal laborHours = BigDecimal.ONE;

    @Column(name = "hourly_labor_rate", nullable = false, precision = 8, scale = 2)
    @Builder.Default
    private BigDecimal hourlyLaborRate = new BigDecimal("60.00");

    @Column(name = "packaging_cost", nullable = false, precision = 10, scale = 2)
    @Builder.Default
    private BigDecimal packagingCost = BigDecimal.ZERO;

    @Column(name = "transport_cost", nullable = false, precision = 10, scale = 2)
    @Builder.Default
    private BigDecimal transportCost = BigDecimal.ZERO;

    @Column(name = "suggested_price", nullable = false, precision = 10, scale = 2)
    private BigDecimal suggestedPrice;

    @Column(name = "price_range_min", nullable = false, precision = 10, scale = 2)
    private BigDecimal priceRangeMin;

    @Column(name = "price_range_max", nullable = false, precision = 10, scale = 2)
    private BigDecimal priceRangeMax;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal price;

    @Column(nullable = false)
    @Builder.Default
    private int moq = 1;

    @Column(nullable = false)
    @Builder.Default
    private int stock = 5;

    @Column(name = "in_stock", nullable = false)
    @Builder.Default
    private boolean inStock = true;

    @Column(nullable = false)
    @Builder.Default
    private boolean published = true;

    @Column(nullable = false)
    @Builder.Default
    private boolean moderated = true;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    @Builder.Default
    private ProductStatus status = ProductStatus.published;

    @Column(name = "data_origin", nullable = false, length = 32)
    @Builder.Default
    private String dataOrigin = "live_gemini";

    @Column(nullable = false)
    @Builder.Default
    private int views = 0;

    @Column(name = "inquiries_count", nullable = false)
    @Builder.Default
    private int inquiriesCount = 0;

    @Column(name = "voice_transcript", columnDefinition = "TEXT")
    private String voiceTranscript;

    @Enumerated(EnumType.STRING)
    @Column(name = "source_language", length = 5)
    private LanguageCode sourceLanguage;

    @Column(name = "pricing_reason", columnDefinition = "TEXT")
    private String pricingReason;

    @Column(name = "deleted_at")
    private Instant deletedAt;

    @Version
    @Column(name = "version", nullable = false, columnDefinition = "BIGINT NOT NULL DEFAULT 0")
    @Builder.Default
    private Long version = 0L;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist
    protected void onCreate() {
        Instant now = Instant.now();
        this.createdAt = now;
        this.updatedAt = now;
    }

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = Instant.now();
    }
}
