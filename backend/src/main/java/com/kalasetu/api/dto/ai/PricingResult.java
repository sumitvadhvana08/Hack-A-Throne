package com.kalasetu.api.dto.ai;

import java.util.List;

/**
 * Structured output returned by POST /api/ai/pricing.
 */
public record PricingResult(
        double floorCost,
        double suggestedPrice,
        double fairRangeMin,
        double fairRangeMax,
        CostBreakdown breakdown,
        List<BulkTier> bulkTiers,
        List<ComparableItemDto> comparables,
        double marketTrendPct,
        String qualityTier,
        String reasonEn,
        String reasonHi,
        List<String> tips,
        List<String> warnings,
        String dataOrigin,
        String referenceNote
) {
    public record CostBreakdown(
            double materials,
            double labor,
            double packaging,
            double transport,
            double margin
    ) {}

    public record BulkTier(
            int minQty,
            double unitPrice,
            int discountPct
    ) {}

    public record ComparableItemDto(
            String id,
            String title,
            String category,
            String origin,
            List<String> materialKeywords,
            double laborHours,
            double price,
            String channel,
            double demandTrendPct,
            int similarityScore,
            String datasetTag
    ) {}
}
