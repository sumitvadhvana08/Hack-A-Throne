package com.kalasetu.api.dto.seller;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * Validated request payload for POST /api/seller/messages.
 * threadId and sender identity are derived server-side from JWT + buyerId.
 */
public record SellerMessageRequest(
        @NotNull(message = "buyerId is required.")
        Long buyerId,

        Long productId,

        @NotBlank(message = "Message text is required.")
        @Size(min = 1, max = 2000, message = "Message text must be between 1 and 2000 characters.")
        String text,

        @Size(max = 5, message = "language must be en, hi, or gu.")
        String language
) {
}
