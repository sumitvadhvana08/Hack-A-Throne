package com.kalasetu.api.security;

import com.kalasetu.api.enums.UserRole;
import org.springframework.stereotype.Component;

import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Stores short-lived (60s), single-use, cryptographically random authorization codes
 * bound to both userId and the chosen activeRole, so JWTs are never exposed in URLs.
 */
@Component
public class OAuth2AuthorizationCodeStore {

    private static final SecureRandom SECURE_RANDOM = new SecureRandom();
    private static final Duration CODE_TTL = Duration.ofSeconds(60);

    public record CodePayload(Long userId, UserRole activeRole) {}

    private record Entry(Long userId, UserRole activeRole, Instant expiresAt) {}

    private final ConcurrentHashMap<String, Entry> store = new ConcurrentHashMap<>();

    public String createCode(Long userId, UserRole activeRole) {
        cleanupExpired();
        byte[] bytes = new byte[32];
        SECURE_RANDOM.nextBytes(bytes);
        String code = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        store.put(code, new Entry(userId, activeRole, Instant.now().plus(CODE_TTL)));
        return code;
    }

    public String createCode(Long userId) {
        return createCode(userId, null);
    }

    public Optional<CodePayload> consumeCodePayload(String code) {
        if (code == null || code.isBlank()) {
            return Optional.empty();
        }
        Entry entry = store.remove(code.trim());
        if (entry == null || Instant.now().isAfter(entry.expiresAt())) {
            return Optional.empty();
        }
        return Optional.of(new CodePayload(entry.userId(), entry.activeRole()));
    }

    public Optional<Long> consumeCode(String code) {
        return consumeCodePayload(code).map(CodePayload::userId);
    }

    private void cleanupExpired() {
        Instant now = Instant.now();
        store.entrySet().removeIf(e -> now.isAfter(e.getValue().expiresAt()));
    }
}
