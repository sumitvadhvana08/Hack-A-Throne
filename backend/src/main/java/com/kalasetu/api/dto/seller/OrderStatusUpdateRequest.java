package com.kalasetu.api.dto.seller;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * Request payload for PATCH /api/seller/orders/{id}/status.
 * Allowed transitions: confirmed -> in_production -> shipped -> completed.
 */
public record OrderStatusUpdateRequest(
        @NotBlank(message = "status is required.")
        @Size(max = 20, message = "Invalid status.")
        String status
) {
}
