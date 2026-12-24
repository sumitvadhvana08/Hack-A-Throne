package com.kalasetu.api.dto.ai;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

/**
 * Request payload for POST /api/ai/pricing.
 */
public record PricingRequest(
        @NotBlank(message = "Category is required.")
        @Size(max = 32, message = "Invalid category.")
        String category,

        @Size(max = 160)
        String titleEn,

        @Size(max = 2000)
        String descriptionEn,

        List<String> materials,

        String imageBase64,

        @Size(max = 512)
        String imageUrl,

        @NotNull(message = "rawMaterialCost is required.")
        @DecimalMin(value = "0.0", message = "rawMaterialCost cannot be negative.")
        Double rawMaterialCost,

        @NotNull(message = "laborHours is required.")
        @DecimalMin(value = "0.0", message = "laborHours cannot be negative.")
        @DecimalMax(value = "2000.0", message = "laborHours exceeds sane limit.")
        Double laborHours,

        @NotNull(message = "hourlyLaborRate is required.")
        @DecimalMin(value = "0.0", message = "hourlyLaborRate cannot be negative.")
        @DecimalMax(value = "10000.0", message = "hourlyLaborRate exceeds sane limit.")
        Double hourlyLaborRate,

        @DecimalMin(value = "0.0", message = "packagingCost cannot be negative.")
        Double packagingCost,

        @DecimalMin(value = "0.0", message = "transportCost cannot be negative.")
        Double transportCost,

        @DecimalMin(value = "0.0", message = "desiredMarginPct cannot be negative.")
        @DecimalMax(value = "300.0", message = "desiredMarginPct must be between 0 and 300.")
        Double desiredMarginPct,

        @Min(value = 1, message = "quantity must be at least 1.")
        Integer quantity
) {
}
