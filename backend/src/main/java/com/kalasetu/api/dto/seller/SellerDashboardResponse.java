package com.kalasetu.api.dto.seller;

import java.math.BigDecimal;

/**
 * Dashboard KPI summary returned by GET /api/seller/dashboard.
 * All money values use BigDecimal (never double).
 */
public record SellerDashboardResponse(
        long totalListings,
        long activeListings,
        long openInquiries,
        long activeOrders,
        long completedOrders,
        BigDecimal monthlyRevenue,
        long unreadMessages,
        long unreadNotifications
) {
}
