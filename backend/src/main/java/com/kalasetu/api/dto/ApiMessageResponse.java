package com.kalasetu.api.dto;

import java.time.Instant;

public record ApiMessageResponse(
        boolean success,
        String message,
        Long cooldownSeconds,
        Instant timestamp
) {
    public static ApiMessageResponse ok(String message) {
        return new ApiMessageResponse(true, message, null, Instant.now());
    }

    public static ApiMessageResponse okWithCooldown(String message, long cooldownSeconds) {
        return new ApiMessageResponse(true, message, cooldownSeconds, Instant.now());
    }
}
