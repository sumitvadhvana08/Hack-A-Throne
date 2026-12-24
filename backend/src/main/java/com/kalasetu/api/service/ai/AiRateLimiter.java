package com.kalasetu.api.service.ai;

import com.kalasetu.api.config.AiProperties;
import com.kalasetu.api.exception.OtpRateLimitException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Simple in-memory sliding-window token bucket per (userId, feature).
 * Limit is configured via kalasetu.ai.rate-limit-per-hour (default 20/hour).
 */
@Service
@RequiredArgsConstructor
public class AiRateLimiter {

    private static final long WINDOW_SECONDS = 3600L;

    private record Bucket(int count, Instant resetAt) {}

    private final ConcurrentHashMap<String, Bucket> buckets = new ConcurrentHashMap<>();
    private final AiProperties aiProperties;

    public void checkAndConsume(Long userId, String feature) {
        if (userId == null) {
            return;
        }
        int maxPerHour = Math.max(1, aiProperties.getRateLimitPerHour());
        String key = userId + ":" + (feature == null ? "default" : feature);
        Instant now = Instant.now();

        buckets.compute(key, (k, existing) -> {
            if (existing == null || now.isAfter(existing.resetAt())) {
                return new Bucket(1, now.plusSeconds(WINDOW_SECONDS));
            }
            if (existing.count() >= maxPerHour) {
                long retryAfter = Math.max(1, existing.resetAt().getEpochSecond() - now.getEpochSecond());
                throw new OtpRateLimitException(
                        "AI rate limit reached for " + feature + ". Please try again later.",
                        retryAfter
                );
            }
            return new Bucket(existing.count() + 1, existing.resetAt());
        });
    }
}
