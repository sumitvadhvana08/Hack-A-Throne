package com.kalasetu.api.service;

import com.kalasetu.api.entity.RefreshToken;
import com.kalasetu.api.entity.User;
import com.kalasetu.api.enums.UserRole;
import com.kalasetu.api.exception.UnauthorizedException;
import com.kalasetu.api.repository.RefreshTokenRepository;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;

/**
 * Issues, rotates, and revokes session-scoped refresh tokens bound strictly to one active_role.
 * Never stores raw tokens in the database (SHA-256 hex hash only) and never logs token values.
 */
@Service
@RequiredArgsConstructor
public class RefreshTokenService {

    public static final String REFRESH_COOKIE_NAME = "kalasetu_refresh_token";
    private static final Duration REFRESH_TTL = Duration.ofDays(7);
    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    private final RefreshTokenRepository refreshTokenRepository;
    private final RoleService roleService;

    public record IssuedSession(String rawRefreshToken, User user, UserRole activeRole) {}

    @Transactional
    public String issueRefreshToken(User user, UserRole activeRole) {
        if (activeRole == null) {
            throw new IllegalArgumentException("activeRole is required to issue a refresh token.");
        }
        String raw = generateOpaqueToken();
        refreshTokenRepository.save(RefreshToken.builder()
                .user(user)
                .tokenHash(sha256Hex(raw))
                .activeRole(activeRole)
                .expiresAt(Instant.now().plus(REFRESH_TTL))
                .revoked(false)
                .build());
        return raw;
    }

    /**
     * Rotates the refresh token while strictly preserving the exact same active_role.
     * Clients can never upgrade or switch roles through refresh.
     */
    @Transactional
    public IssuedSession rotateRefreshToken(String rawToken) {
        if (rawToken == null || rawToken.isBlank()) {
            throw new UnauthorizedException("Refresh token missing.");
        }
        RefreshToken existing = refreshTokenRepository.findByTokenHash(sha256Hex(rawToken.trim()))
                .orElseThrow(() -> new UnauthorizedException("Invalid or expired refresh token."));

        if (existing.isRevoked() || Instant.now().isAfter(existing.getExpiresAt())) {
            throw new UnauthorizedException("Refresh token has expired or been revoked. Please sign in again.");
        }

        User user = existing.getUser();
        if (user == null || !user.isEnabled()) {
            throw new UnauthorizedException("This account has been disabled.");
        }
        UserRole boundRole = existing.getActiveRole();
        if (!roleService.hasRole(user, boundRole)) {
            existing.setRevoked(true);
            refreshTokenRepository.save(existing);
            throw new UnauthorizedException("Session role is no longer valid for this account.");
        }

        existing.setRevoked(true);
        refreshTokenRepository.save(existing);

        String newRaw = issueRefreshToken(user, boundRole);
        return new IssuedSession(newRaw, user, boundRole);
    }

    /**
     * Revokes ONLY the refresh token presented by this session (leaves other sessions/roles active).
     */
    @Transactional
    public void revokeSingleToken(String rawToken) {
        if (rawToken == null || rawToken.isBlank()) return;
        refreshTokenRepository.findByTokenHash(sha256Hex(rawToken.trim())).ifPresent(token -> {
            token.setRevoked(true);
            refreshTokenRepository.save(token);
        });
    }

    public void attachCookie(HttpServletRequest request, HttpServletResponse response, String rawToken) {
        ResponseCookie cookie = ResponseCookie.from(REFRESH_COOKIE_NAME, rawToken)
                .httpOnly(true)
                .secure(request != null && request.isSecure())
                .path("/api/auth")
                .sameSite("Lax")
                .maxAge(REFRESH_TTL)
                .build();
        response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
    }

    public void clearCookie(HttpServletRequest request, HttpServletResponse response) {
        ResponseCookie cookie = ResponseCookie.from(REFRESH_COOKIE_NAME, "")
                .httpOnly(true)
                .secure(request != null && request.isSecure())
                .path("/api/auth")
                .sameSite("Lax")
                .maxAge(Duration.ZERO)
                .build();
        response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
    }

    public String extractCookie(HttpServletRequest request) {
        if (request == null || request.getCookies() == null) return null;
        for (Cookie cookie : request.getCookies()) {
            if (REFRESH_COOKIE_NAME.equals(cookie.getName())) {
                return cookie.getValue();
            }
        }
        return null;
    }

    private String generateOpaqueToken() {
        byte[] bytes = new byte[32];
        SECURE_RANDOM.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    static String sha256Hex(String input) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            byte[] digest = md.digest(input.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (Exception ex) {
            throw new IllegalStateException("SHA-256 unavailable.", ex);
        }
    }
}
