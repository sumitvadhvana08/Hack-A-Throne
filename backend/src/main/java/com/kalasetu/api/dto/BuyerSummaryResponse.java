package com.kalasetu.api.dto;

/**
 * Dashboard counts scoped to the authenticated buyer.
 */
public record BuyerSummaryResponse(
        long savedProductsCount,
        long savedArtisansCount,
        long savedItemsCount,
        long openRfqsCount,
        long activeOrdersCount,
        long unreadMessagesCount
) {
}
