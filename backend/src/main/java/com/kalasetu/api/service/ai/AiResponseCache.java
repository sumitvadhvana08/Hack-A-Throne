package com.kalasetu.api.service.ai;

import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.HexFormat;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Simple in-memory short-TTL response cache keyed by SHA-256 hash of request inputs.
 * Saves Gemini API quota when identical catalog or pricing requests are repeated during demos.
 */
@Service
public class AiResponseCache {

    private static final long DEFAULT_TTL_SECONDS = 600L; // 10 minutes
    private static final int MAX_ENTRIES = 200;

    private record Entry(Object value, Instant expiresAt) {}

    private final ConcurrentHashMap<String, Entry> cache = new ConcurrentHashMap<>();

    public String keyOf(String namespace, String rawInput) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            byte[] digest = md.digest((namespace + "|" + (rawInput == null ? "" : rawInput)).getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (Exception ex) {
            return namespace + "|" + String.valueOf(rawInput).hashCode();
        }
    }

    @SuppressWarnings("unchecked")
    public <T> Optional<T> get(String key, Class<T> type) {
        Entry entry = cache.get(key);
        if (entry == null) return Optional.empty();
        if (Instant.now().isAfter(entry.expiresAt())) {
            cache.remove(key);
            return Optional.empty();
        }
        if (!type.isInstance(entry.value())) return Optional.empty();
        return Optional.of((T) entry.value());
    }

    public void put(String key, Object value) {
        if (value == null) return;
        if (cache.size() >= MAX_ENTRIES) {
            Instant now = Instant.now();
            cache.entrySet().removeIf(e -> now.isAfter(e.getValue().expiresAt()));
            if (cache.size() >= MAX_ENTRIES) {
                cache.clear();
            }
        }
        cache.put(key, new Entry(value, Instant.now().plusSeconds(DEFAULT_TTL_SECONDS)));
    }
}
