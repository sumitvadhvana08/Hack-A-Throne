package com.kalasetu.api.entity;

import com.kalasetu.api.enums.CraftCategory;
import com.kalasetu.api.enums.LanguageCode;
import com.kalasetu.api.enums.VerifiedStatus;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToOne;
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

@Entity
@Table(name = "artisans")
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Artisan {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne
    @JoinColumn(name = "user_id", unique = true)
    private User user;

    @Column(nullable = false, length = 120)
    private String name;

    @Column(nullable = false, length = 120)
    private String cluster;

    @Column(nullable = false, length = 80)
    @Builder.Default
    private String state = "India";

    @Enumerated(EnumType.STRING)
    @Column(name = "craft_focus", nullable = false, length = 20)
    @Builder.Default
    private CraftCategory craftFocus = CraftCategory.textile;

    @Column(name = "phone_masked", length = 32)
    private String phoneMasked;

    @Enumerated(EnumType.STRING)
    @Column(name = "preferred_language", nullable = false, length = 5)
    @Builder.Default
    private LanguageCode preferredLanguage = LanguageCode.hi;

    @Column(name = "verified_gi", nullable = false)
    @Builder.Default
    private boolean verifiedGI = false;

    @Enumerated(EnumType.STRING)
    @Column(name = "verified_status", nullable = false, length = 20)
    @Builder.Default
    private VerifiedStatus verifiedStatus = VerifiedStatus.pending;

    @Column(name = "onboarded_at", nullable = false)
    private LocalDate onboardedAt;

    @Column(name = "monthly_revenue", nullable = false, precision = 12, scale = 2)
    @Builder.Default
    private BigDecimal monthlyRevenue = BigDecimal.ZERO;

    @Column(name = "completed_orders", nullable = false)
    @Builder.Default
    private int completedOrders = 0;

    @Column(name = "active_listings", nullable = false)
    @Builder.Default
    private int activeListings = 0;

    @Column(name = "production_capacity", length = 120)
    private String productionCapacity;

    @Column(columnDefinition = "TEXT")
    private String bio;

    @Column(name = "avatar_url", length = 512)
    private String avatarUrl;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist
    protected void onCreate() {
        Instant now = Instant.now();
        this.createdAt = now;
        this.updatedAt = now;
        if (this.onboardedAt == null) {
            this.onboardedAt = LocalDate.now();
        }
    }

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = Instant.now();
    }
}
