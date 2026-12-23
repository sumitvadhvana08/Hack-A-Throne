package com.kalasetu.api.security;

import org.springframework.stereotype.Component;

import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Stores short-lived (60s), single-use, cryptographically random authorization codes
 * so JWT access tokens are never exposed in OAuth2 redirect URL query parameters.
 */
@Component
public class OAuth2AuthorizationCodeStore {

    private static final SecureRandom SECURE_RANDOM = new SecureRandom();
    private static final Duration CODE_TTL = Duration.ofSeconds(60);

    private record Entry(Long userId, Instant expiresAt) {
    }

    private final ConcurrentHashMap<String, Entry> store = new ConcurrentHashMap<>();

    public String createCode(Long userId) {
        cleanupExpired();
        byte[] bytes = new byte[32];
        SECURE_RANDOM.nextBytes(bytes);
        String code = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        store.put(code, new Entry(userId, Instant.now().plus(CODE_TTL)));
        return code;
    }

    public Optional<Long> consumeCode(String code) {
        if (code == null || code.isBlank()) {
            return Optional.empty();
        }
        Entry entry = store.remove(code.trim());
        if (entry == null || Instant.now().isAfter(entry.expiresAt())) {
            return Optional.empty();
        }
        return Optional.of(entry.userId());
    }

    private void cleanupExpired() {
        Instant now = Instant.now();
        store.entrySet().removeIf(e -> now.isAfter(e.getValue().expiresAt()));
    }
}
