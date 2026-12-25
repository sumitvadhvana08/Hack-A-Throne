package com.kalasetu.api.service;

import com.kalasetu.api.config.AuthProperties;
import com.kalasetu.api.entity.User;
import com.kalasetu.api.enums.UserRole;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Base64;
import java.util.Date;

/**
 * Generates and validates HMAC-SHA JWT access tokens containing userId, email, and role.
 */
@Service
@RequiredArgsConstructor
public class JwtService {

    private final AuthProperties authProperties;

    public String generateAccessToken(User user) {
        return generateAccessToken(user, user.getRole());
    }

    /**
     * Issues an access JWT bound to exactly ONE active role for this session (never the full role list).
     */
    public String generateAccessToken(User user, UserRole activeRole) {
        Instant now = Instant.now();
        Instant expiry = now.plusMillis(authProperties.getJwt().getExpirationMs());
        String roleClaim = activeRole != null ? activeRole.name() : "UNASSIGNED";

        return Jwts.builder()
                .subject(String.valueOf(user.getId()))
                .claim("email", user.getEmail())
                .claim("role", roleClaim)
                .issuedAt(Date.from(now))
                .expiration(Date.from(expiry))
                .signWith(getSigningKey())
                .compact();
    }

    public long getExpirationMs() {
        return authProperties.getJwt().getExpirationMs();
    }

    public Claims parseClaims(String token) {
        return Jwts.parser()
                .verifyWith(getSigningKey())
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }

    public boolean isValid(String token) {
        try {
            parseClaims(token);
            return true;
        } catch (JwtException | IllegalArgumentException ex) {
            return false;
        }
    }

    public Long extractUserId(String token) {
        return Long.valueOf(parseClaims(token).getSubject());
    }

    public String extractEmail(String token) {
        return parseClaims(token).get("email", String.class);
    }

    public String extractRole(String token) {
        return parseClaims(token).get("role", String.class);
    }

    private SecretKey getSigningKey() {
        String rawSecret = authProperties.getJwt().getSecret();
        if (rawSecret == null || rawSecret.isBlank()) {
            throw new IllegalStateException("JWT secret (app.jwt.secret / JWT_SECRET) must be configured.");
        }
        byte[] keyBytes;
        try {
            byte[] decoded = Base64.getDecoder().decode(rawSecret);
            keyBytes = decoded.length >= 32 ? decoded : rawSecret.getBytes(StandardCharsets.UTF_8);
        } catch (IllegalArgumentException ignored) {
            keyBytes = rawSecret.getBytes(StandardCharsets.UTF_8);
        }
        if (keyBytes.length < 32) {
            throw new IllegalStateException("JWT secret must be at least 32 bytes (256 bits).");
        }
        return Keys.hmacShaKeyFor(keyBytes);
    }
}
