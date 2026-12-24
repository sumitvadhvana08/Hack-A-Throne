package com.kalasetu.api.service.ai;

import com.kalasetu.api.dto.ai.PricingRequest;
import com.kalasetu.api.dto.ai.PricingResult;
import com.kalasetu.api.dto.ai.PricingResult.BulkTier;
import com.kalasetu.api.dto.ai.PricingResult.ComparableItemDto;
import com.kalasetu.api.dto.ai.PricingResult.CostBreakdown;
import com.kalasetu.api.exception.BadRequestException;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

/**
 * Pure deterministic pricing core — never lets an LLM invent final prices.
 */
@Component
public class PricingEngine {

    public static final double MIN_ADJUSTMENT_PCT = -15.0;
    public static final double MAX_ADJUSTMENT_PCT = 25.0;
    public static final double MAX_MARGIN_PCT = 300.0;
    public static final double MAX_HOURLY_RATE = 10000.0;

    public record CostCalculation(
            double materials,
            double labor,
            double packaging,
            double transport,
            double floorCost,
            double marginPct,
            double marginAmount,
            double priceWithMargin
    ) {}

    public record BenchmarkStats(
            int count,
            double minPrice,
            double medianPrice,
            double maxPrice,
            double avgTrendPct
    ) {}

    public CostCalculation computeCosts(PricingRequest req) {
        double materials = nonNegative("rawMaterialCost", req.rawMaterialCost());
        double laborHours = nonNegative("laborHours", req.laborHours());
        double hourlyRate = nonNegative("hourlyLaborRate", req.hourlyLaborRate());
        if (hourlyRate > MAX_HOURLY_RATE) {
            throw new BadRequestException("hourlyLaborRate must be <= " + MAX_HOURLY_RATE);
        }
        double packaging = nonNegative("packagingCost", req.packagingCost() == null ? 0.0 : req.packagingCost());
        double transport = nonNegative("transportCost", req.transportCost() == null ? 0.0 : req.transportCost());
        double marginPct = req.desiredMarginPct() == null ? 35.0 : req.desiredMarginPct();
        if (marginPct < 0.0 || marginPct > MAX_MARGIN_PCT) {
            throw new BadRequestException("desiredMarginPct must be between 0 and 300.");
        }

        double labor = round2(laborHours * hourlyRate);
        double floorCost = round2(materials + labor + packaging + transport);
        double marginAmount = round2(floorCost * (marginPct / 100.0));
        double priceWithMargin = round2(floorCost + marginAmount);

        return new CostCalculation(materials, labor, packaging, transport, floorCost, marginPct, marginAmount, priceWithMargin);
    }

    public BenchmarkStats computeStats(List<ComparableItemDto> comparables) {
        if (comparables == null || comparables.isEmpty()) {
            return new BenchmarkStats(0, 0.0, 0.0, 0.0, 0.0);
        }
        double[] prices = comparables.stream().mapToDouble(ComparableItemDto::price).sorted().toArray();
        double min = prices[0];
        double max = prices[prices.length - 1];
        double median = prices.length % 2 == 1
                ? prices[prices.length / 2]
                : (prices[prices.length / 2 - 1] + prices[prices.length / 2]) / 2.0;
        double avgTrend = comparables.stream().mapToDouble(ComparableItemDto::demandTrendPct).average().orElse(0.0);
        return new BenchmarkStats(prices.length, round2(min), round2(median), round2(max), round1(avgTrend));
    }

    public PricingResult buildResult(
            CostCalculation costs,
            List<ComparableItemDto> topComparables,
            BenchmarkStats stats,
            String qualityTier,
            double requestedAdjustmentPct,
            String reasonEn,
            String reasonHi,
            List<String> tips,
            String dataOrigin
    ) {
        double clampedAdj = clamp(requestedAdjustmentPct, MIN_ADJUSTMENT_PCT, MAX_ADJUSTMENT_PCT);
        double adjusted = costs.priceWithMargin() * (1.0 + (clampedAdj / 100.0));
        double roundedTo10 = Math.round(adjusted / 10.0) * 10.0;
        // Guarantee suggested price never drops below floor cost
        double suggestedPrice = Math.max(costs.floorCost(), roundedTo10);

        double fairRangeMin = Math.max(costs.floorCost(), roundToWhole(suggestedPrice * 0.88));
        double fairRangeMax = roundToWhole(suggestedPrice * 1.12);

        List<BulkTier> bulkTiers = List.of(
                new BulkTier(10, Math.max(costs.floorCost(), roundToWhole(suggestedPrice * 0.94)), 6),
                new BulkTier(25, Math.max(costs.floorCost(), roundToWhole(suggestedPrice * 0.88)), 12),
                new BulkTier(50, Math.max(costs.floorCost(), roundToWhole(suggestedPrice * 0.82)), 18)
        );

        List<String> warnings = new ArrayList<>();
        if (stats.count() < 3) {
            warnings.add("Limited market data, price is an estimate based mostly on your costs.");
        }
        if (costs.floorCost() <= 0) {
            warnings.add("Total production cost is 0. Enter material and labor costs for an accurate price.");
        }

        String safeTier = normalizeTier(qualityTier);
        List<String> safeTips = (tips == null || tips.isEmpty())
                ? List.of("Add clear dimensions and packaging photos to build buyer trust.")
                : tips.stream().limit(3).toList();

        return new PricingResult(
                costs.floorCost(),
                suggestedPrice,
                fairRangeMin,
                fairRangeMax,
                new CostBreakdown(costs.materials(), costs.labor(), costs.packaging(), costs.transport(), costs.marginAmount()),
                bulkTiers,
                topComparables == null ? List.of() : topComparables,
                stats.avgTrendPct(),
                safeTier,
                reasonEn,
                reasonHi,
                safeTips,
                warnings,
                dataOrigin,
                "Reference benchmark data (curated sample records, not live market prices)."
        );
    }

    public double clamp(double value, double min, double max) {
        if (Double.isNaN(value) || Double.isInfinite(value)) return 0.0;
        return Math.max(min, Math.min(max, value));
    }

    private String normalizeTier(String tier) {
        if (tier == null) return "standard";
        String t = tier.trim().toLowerCase();
        return ("basic".equals(t) || "standard".equals(t) || "premium".equals(t)) ? t : "standard";
    }

    private double nonNegative(String name, Double value) {
        if (value == null || Double.isNaN(value) || value < 0.0) {
            throw new BadRequestException(name + " must be a non-negative number.");
        }
        return value;
    }

    private double round2(double v) {
        return Math.round(v * 100.0) / 100.0;
    }

    private double round1(double v) {
        return Math.round(v * 10.0) / 10.0;
    }

    private double roundToWhole(double v) {
        return Math.round(v);
    }
}
