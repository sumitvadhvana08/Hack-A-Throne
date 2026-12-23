package com.kalasetu.api.entity;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(
        name = "buyer_inquiries",
        indexes = {
                @Index(name = "idx_inq_artisan", columnList = "artisan_id"),
                @Index(name = "idx_inq_buyer", columnList = "buyer_id")
        }
)
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class BuyerInquiry {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false)
    @JoinColumn(name = "product_id", nullable = false)
    private Product product;

    @Column(name = "product_title", nullable = false, length = 200)
    private String productTitle;

    @Column(name = "product_image", columnDefinition = "MEDIUMTEXT")
    private String productImage;

    @ManyToOne(optional = false)
    @JoinColumn(name = "artisan_id", nullable = false)
    private Artisan artisan;

    @Column(name = "artisan_name", nullable = false, length = 120)
    private String artisanName;

    @ManyToOne
    @JoinColumn(name = "buyer_id")
    private BuyerProfile buyer;

    @Column(name = "buyer_name", nullable = false, length = 120)
    private String buyerName;

    @Column(nullable = false, length = 160)
    private String organization;

    @Column(name = "buyer_type", nullable = false, length = 32)
    @Builder.Default
    private String buyerType = "b2b_retailer";

    @Column(nullable = false)
    private int quantity;

    @Column(name = "offered_price_per_unit", nullable = false, precision = 10, scale = 2)
    private BigDecimal offeredPricePerUnit;

    @Column(name = "counter_price_per_unit", precision = 10, scale = 2)
    private BigDecimal counterPricePerUnit;

    @Column(name = "delivery_location", length = 160)
    private String deliveryLocation;

    @Column(name = "required_by_date")
    private LocalDate requiredByDate;

    @Column(name = "production_timeline_days")
    private Integer productionTimelineDays;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String message;

    /** Allowed values: "new", "countered", "accepted", "declined" */
    @Column(nullable = false, length = 20)
    @Builder.Default
    private String status = "new";

    @Column(name = "artisan_response", columnDefinition = "TEXT")
    private String artisanResponse;

    @OneToMany(mappedBy = "inquiry", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("createdAt ASC")
    @Builder.Default
    private List<QuotationEvent> history = new ArrayList<>();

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
