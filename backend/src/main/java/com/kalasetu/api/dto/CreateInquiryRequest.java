package com.kalasetu.api.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Future;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDate;

public record CreateInquiryRequest(
        @NotNull(message = "productId is required")
        Long productId,

        @NotNull(message = "Quantity is required")
        @Min(value = 1, message = "Quantity must be at least 1")
        Integer quantity,

        @NotNull(message = "Offered price per unit is required")
        @DecimalMin(value = "0.01", message = "Offered price per unit must be greater than 0")
        BigDecimal offeredPricePerUnit,

        @Size(max = 160, message = "Delivery location must be at most 160 characters")
        String deliveryLocation,

        @Future(message = "Required by date must be in the future")
        LocalDate requiredByDate,

        @Size(max = 32, message = "Buyer type must be at most 32 characters")
        String buyerType,

        @NotBlank(message = "Message is required")
        @Size(max = 2000, message = "Message must be at most 2000 characters")
        String message
) {
}
