package com.kalasetu.api.dto;

import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.util.List;

/**
 * Validated request payload for updating the authenticated buyer's organization profile.
 * Buyer identity always comes from the JWT SecurityContext, never from this DTO.
 */
public record BuyerProfilePatchRequest(
        @Size(min = 2, max = 160, message = "Business name must be between 2 and 160 characters")
        String businessName,

        @Size(min = 2, max = 120, message = "Contact person must be between 2 and 120 characters")
        String contactPerson,

        @Size(max = 120, message = "Business category must be at most 120 characters")
        String businessCategory,

        @Pattern(
                regexp = "^(retailer|wholesaler|exporter|hospitality|institutional)$",
                message = "Business type must be retailer, wholesaler, exporter, hospitality, or institutional"
        )
        String businessType,

        @Size(min = 2, max = 160, message = "Location must be between 2 and 160 characters")
        String location,

        List<@Pattern(
                regexp = "^(textile|pottery|metalwork|wood|jewelry)$",
                message = "Invalid craft category"
        ) String> preferredCategories,

        @Size(max = 80, message = "Expected monthly quantity must be at most 80 characters")
        String expectedMonthlyQty
) {
}
