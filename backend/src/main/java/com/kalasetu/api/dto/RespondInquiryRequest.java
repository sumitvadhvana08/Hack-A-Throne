package com.kalasetu.api.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

public record RespondInquiryRequest(
        /** ACCEPT | COUNTER | DECLINE (also accepts accepted | countered | declined) */
        @NotBlank(message = "Action or status is required")
        String action,

        @DecimalMin(value = "0.01", message = "Counter price must be greater than 0")
        BigDecimal counterPricePerUnit,

        Integer productionTimelineDays,

        @Size(max = 1000, message = "Note must be at most 1000 characters")
        String note
) {
}
