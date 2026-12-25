package com.kalasetu.api.dto.seller;

import jakarta.validation.constraints.Size;

/**
 * Validated request payload for PATCH /api/seller/profile.
 * Artisan identity is always resolved from the JWT, never from the body.
 */
public record SellerProfileUpdateRequest(
        @Size(min = 2, max = 120, message = "Name must be between 2 and 120 characters.")
        String name,

        @Size(min = 2, max = 120, message = "Cluster must be between 2 and 120 characters.")
        String cluster,

        @Size(min = 2, max = 80, message = "State must be between 2 and 80 characters.")
        String state,

        @Size(max = 20, message = "Invalid craftFocus.")
        String craftFocus,

        @Size(max = 5, message = "preferredLanguage must be en, hi, or gu.")
        String preferredLanguage,

        @Size(max = 120, message = "productionCapacity must be at most 120 characters.")
        String productionCapacity,

        @Size(max = 1500, message = "bio must be at most 1500 characters.")
        String bio,

        @Size(max = 512, message = "avatarUrl is too long.")
        String avatarUrl
) {
}
