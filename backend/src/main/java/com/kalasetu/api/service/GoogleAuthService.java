package com.kalasetu.api.service;

import com.kalasetu.api.entity.User;
import com.kalasetu.api.enums.AuthProvider;
import com.kalasetu.api.enums.UserRole;
import com.kalasetu.api.exception.BadRequestException;
import com.kalasetu.api.exception.UnauthorizedException;
import com.kalasetu.api.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;
import java.util.Set;

/**
 * Handles Google OAuth2 user verification, account creation, safe linking,
 * and automatic second-role addition (Google already verified email ownership).
 * Never creates a duplicate users row for the same email.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class GoogleAuthService {

    private final UserRepository userRepository;
    private final RoleService roleService;

    public record GoogleAuthResult(User user, UserRole activeRole) {}

    @Transactional
    public User authenticateGoogleUser(OAuth2User oAuth2User, UserRole requestedRole) {
        return authenticateGoogleUserWithRole(oAuth2User, requestedRole).user();
    }

    @Transactional
    public GoogleAuthResult authenticateGoogleUserWithRole(OAuth2User oAuth2User, UserRole requestedRole) {
        if (oAuth2User == null) {
            throw new UnauthorizedException("Invalid Google OAuth2 response.");
        }
        if (requestedRole == UserRole.ADMIN) {
            throw new BadRequestException("ADMIN role cannot be assigned through public authentication.");
        }

        String googleId = oAuth2User.getAttribute("sub");
        String emailRaw = oAuth2User.getAttribute("email");
        Boolean emailVerified = oAuth2User.getAttribute("email_verified");
        String fullName = oAuth2User.getAttribute("name");
        String pictureUrl = oAuth2User.getAttribute("picture");

        if (googleId == null || googleId.isBlank() || emailRaw == null || emailRaw.isBlank()) {
            throw new UnauthorizedException("Google account is missing required email or identifier.");
        }
        if (!Boolean.TRUE.equals(emailVerified)) {
            throw new UnauthorizedException("Google email address must be verified before signing in.");
        }

        String email = emailRaw.trim().toLowerCase();

        // 1. Existing user by Google provider ID
        Optional<User> byGoogleId = userRepository.findByGoogleId(googleId);
        if (byGoogleId.isPresent()) {
            User existing = byGoogleId.get();
            ensureEnabled(existing);
            fillMissingProfileFields(existing, fullName, pictureUrl);
            UserRole active = resolveOrAddRole(existing, requestedRole);
            return new GoogleAuthResult(userRepository.save(existing), active);
        }

        // 2. Existing user by verified email (safe linking + second role without OTP)
        Optional<User> byEmail = userRepository.findByEmailIgnoreCase(email);
        if (byEmail.isPresent()) {
            User existing = byEmail.get();
            ensureEnabled(existing);
            if (existing.getGoogleId() != null && !existing.getGoogleId().equals(googleId)) {
                throw new UnauthorizedException("This email is already linked to a different Google account.");
            }
            existing.setGoogleId(googleId);
            existing.setEmailVerified(true);
            existing.setAuthProvider(
                    existing.getAuthProvider() == AuthProvider.EMAIL_OTP || existing.getAuthProvider() == AuthProvider.LOCAL
                            ? AuthProvider.BOTH
                            : AuthProvider.GOOGLE
            );
            fillMissingProfileFields(existing, fullName, pictureUrl);
            User saved = userRepository.save(existing);
            UserRole active = resolveOrAddRole(saved, requestedRole);
            return new GoogleAuthResult(saved, active);
        }

        // 3. Brand-new Google user (default to BUYER only if no role cookie? Keep explicit role requirement unless chosen)
        User newUser = User.builder()
                .googleId(googleId)
                .email(email)
                .fullName(fullName != null && !fullName.isBlank() ? fullName.trim() : null)
                .profilePictureUrl(pictureUrl != null && !pictureUrl.isBlank() ? pictureUrl.trim() : null)
                .role(requestedRole)
                .authProvider(AuthProvider.GOOGLE)
                .emailVerified(true)
                .enabled(true)
                .build();
        User saved = userRepository.save(newUser);
        if (requestedRole != null) {
            roleService.addRole(saved, requestedRole);
        }
        return new GoogleAuthResult(saved, requestedRole);
    }

    private UserRole resolveOrAddRole(User user, UserRole requestedRole) {
        if (requestedRole != null) {
            // Google verified the email — safe to add second role (SELLER or BUYER) idempotently
            if (!roleService.hasRole(user, requestedRole)) {
                roleService.addRole(user, requestedRole);
            } else {
                roleService.ensureProfileForRole(user, requestedRole);
            }
            if (user.getRole() == null) {
                user.setRole(requestedRole);
            }
            return requestedRole;
        }
        Set<UserRole> roles = roleService.getRoles(user);
        UserRole existing = user.getRole() != null ? user.getRole() : roles.stream().findFirst().orElse(null);
        if (existing != null && existing != UserRole.ADMIN) {
            roleService.ensureProfileForRole(user, existing);
        }
        return existing;
    }

    private void ensureEnabled(User user) {
        if (!user.isEnabled()) {
            throw new UnauthorizedException("This account has been disabled.");
        }
    }

    private void fillMissingProfileFields(User user, String fullName, String pictureUrl) {
        if ((user.getFullName() == null || user.getFullName().isBlank())
                && fullName != null && !fullName.isBlank()) {
            user.setFullName(fullName.trim());
        }
        if ((user.getProfilePictureUrl() == null || user.getProfilePictureUrl().isBlank())
                && pictureUrl != null && !pictureUrl.isBlank()) {
            user.setProfilePictureUrl(pictureUrl.trim());
        }
    }
}
