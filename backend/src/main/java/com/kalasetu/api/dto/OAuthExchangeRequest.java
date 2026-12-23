package com.kalasetu.api.dto;

import jakarta.validation.constraints.NotBlank;

public record OAuthExchangeRequest(
        @NotBlank(message = "Authorization code is required")
        String code
) {
}
