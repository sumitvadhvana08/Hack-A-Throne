package com.kalasetu.api.dto.ai;

import java.util.List;

/**
 * Structured multilingual catalog listing produced by POST /api/ai/catalog.
 */
public record CatalogResult(
        LocalizedListing en,
        LocalizedListing hi,
        List<String> materials,
        String color,
        String technique,
        String suggestedDimensions,
        String careInstructions,
        String hsnCode,
        String gemCategory,
        Integer productionDaysEstimate,
        String dataOrigin
) {
    public record LocalizedListing(
            String title,
            String shortDescription,
            String longDescription,
            List<String> bullets,
            List<String> tags
    ) {}
}
