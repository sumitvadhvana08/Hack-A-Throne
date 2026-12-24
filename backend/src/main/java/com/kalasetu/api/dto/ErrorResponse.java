package com.kalasetu.api.dto;

import com.fasterxml.jackson.annotation.JsonInclude;

import java.time.Instant;
import java.util.Map;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record ErrorResponse(
        Instant timestamp,
        int status,
        String error,
        String message,
        String code,
        Long retryAfterSeconds,
        Map<String, String> fieldErrors
) {
    public ErrorResponse(
            Instant timestamp,
            int status,
            String error,
            String message,
            Long retryAfterSeconds,
            Map<String, String> fieldErrors
    ) {
        this(timestamp, status, error, message, null, retryAfterSeconds, fieldErrors);
    }
}
