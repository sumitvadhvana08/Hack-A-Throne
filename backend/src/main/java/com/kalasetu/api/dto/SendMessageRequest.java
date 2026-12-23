package com.kalasetu.api.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record SendMessageRequest(
        @NotNull(message = "artisanId is required")
        Long artisanId,

        Long productId,

        @NotBlank(message = "Message text is required")
        @Size(min = 1, max = 2000, message = "Message must be between 1 and 2000 characters")
        String text,

        @Pattern(regexp = "^(en|hi|gu)$", message = "Language must be en, hi, or gu")
        String language
) {
}
