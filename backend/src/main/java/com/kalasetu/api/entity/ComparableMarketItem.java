package com.kalasetu.api.entity;

import com.kalasetu.api.enums.CraftCategory;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;

@Entity
@Table(name = "comparable_market_items")
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ComparableMarketItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 160)
    private String title;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private CraftCategory category;

    @Column(nullable = false, length = 120)
    private String origin;

    @Column(name = "material_keywords_json", nullable = false, columnDefinition = "TEXT")
    private String materialKeywordsJson;

    @Column(name = "labor_hours", nullable = false, precision = 6, scale = 2)
    private BigDecimal laborHours;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal price;

    @Column(nullable = false, length = 100)
    private String channel;

    @Column(name = "demand_trend_pct", nullable = false, precision = 5, scale = 2)
    @Builder.Default
    private BigDecimal demandTrendPct = BigDecimal.ZERO;
}
