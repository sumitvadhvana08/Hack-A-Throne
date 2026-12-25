package com.kalasetu.api.service;

import com.kalasetu.api.dto.AuthResponse;
import com.kalasetu.api.dto.UserResponse;
import com.kalasetu.api.entity.User;
import com.kalasetu.api.enums.UserRole;
import com.kalasetu.api.exception.ResourceNotFoundException;
import com.kalasetu.api.exception.UnauthorizedException;
import com.kalasetu.api.repository.UserRepository;
import com.kalasetu.api.security.OAuth2AuthorizationCodeStore;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Set;

/**
 * Handles /me, Google OAuth code exchange, session refresh (preserving activeRole),
 * and single-session logout. No direct role-switch endpoint exists by design.
 */
@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final JwtService jwtService;
    private final OAuth2AuthorizationCodeStore codeStore;
    private final RoleService roleService;
    private final RefreshTokenService refreshTokenService;

    public record SessionTokens(AuthResponse response, String rawRefreshToken) {}

    @Transactional(readOnly = true)
    public UserResponse getCurrentUser(Long userId) {
        return getCurrentUser(userId, null);
    }

    @Transactional(readOnly = true)
    public UserResponse getCurrentUser(Long userId, UserRole activeRole) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User account not found."));
        Set<UserRole> roles = roleService.getRoles(user);
        UserRole effective = activeRole != null ? activeRole : user.getRole();
        return UserResponse.fromEntity(user, effective, roles);
    }

    @Transactional
    public SessionTokens exchangeOAuthCodeWithSession(String code) {
        OAuth2AuthorizationCodeStore.CodePayload payload = codeStore.consumeCodePayload(code)
                .orElseThrow(() -> new UnauthorizedException("Invalid or expired Google sign-in code."));

        User user = userRepository.findById(payload.userId())
                .orElseThrow(() -> new ResourceNotFoundException("User account not found."));

        if (!user.isEnabled()) {
            throw new UnauthorizedException("This account has been disabled.");
        }

        Set<UserRole> roles = roleService.getRoles(user);
        UserRole activeRole = payload.activeRole() != null
                ? payload.activeRole()
                : (user.getRole() != null ? user.getRole() : roles.stream().findFirst().orElse(null));

        if (activeRole == UserRole.BUYER || activeRole == UserRole.SELLER) {
            roleService.ensureProfileForRole(user, activeRole);
        }

        String token = jwtService.generateAccessToken(user, activeRole);
        String rawRefresh = activeRole != null
                ? refreshTokenService.issueRefreshToken(user, activeRole)
                : null;
        AuthResponse response = AuthResponse.of(
                token,
                jwtService.getExpirationMs(),
                UserResponse.fromEntity(user, activeRole, roles)
        );
        return new SessionTokens(response, rawRefresh);
    }

    @Transactional
    public AuthResponse exchangeOAuthCode(String code) {
        return exchangeOAuthCodeWithSession(code).response();
    }

    @Transactional
    public SessionTokens refreshSession(String rawRefreshToken) {
        RefreshTokenService.IssuedSession rotated = refreshTokenService.rotateRefreshToken(rawRefreshToken);
        User user = rotated.user();
        UserRole activeRole = rotated.activeRole();
        Set<UserRole> roles = roleService.getRoles(user);

        String accessToken = jwtService.generateAccessToken(user, activeRole);
        AuthResponse response = AuthResponse.of(
                accessToken,
                jwtService.getExpirationMs(),
                UserResponse.fromEntity(user, activeRole, roles)
        );
        return new SessionTokens(response, rotated.rawRefreshToken());
    }

    @Transactional
    public void logoutSession(String rawRefreshToken) {
        refreshTokenService.revokeSingleToken(rawRefreshToken);
    }
}
