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

/**
 * Handles Google OAuth2 user verification, account creation, and safe linking
 * to existing Email OTP accounts sharing the same verified email.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class GoogleAuthService {

    private final UserRepository userRepository;
    private final ProfileService profileService;

    @Transactional
    public User authenticateGoogleUser(OAuth2User oAuth2User, UserRole requestedRole) {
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

        // 1. Check by Google provider ID first
        Optional<User> byGoogleId = userRepository.findByGoogleId(googleId);
        if (byGoogleId.isPresent()) {
            User existing = byGoogleId.get();
            ensureEnabled(existing);
            fillMissingProfileFields(existing, fullName, pictureUrl);
            if (existing.getRole() == null && requestedRole != null) {
                existing.setRole(requestedRole);
            }
            return userRepository.save(existing);
        }

        // 2. Check by verified email (safe linking for existing Email OTP users)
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
            if (existing.getRole() == null && requestedRole != null) {
                existing.setRole(requestedRole);
            }
            return userRepository.save(existing);
        }

        // 3. Create new Google user (do not assume SELLER/BUYER if none requested)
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
        if (saved.getRole() == UserRole.BUYER) {
            profileService.ensureBuyerProfile(saved);
        }
        return saved;
    }

    private void ensureEnabled(User user) {
        if (!user.isEnabled()) {
            throw new UnauthorizedException("This account has been disabled.");
        }
    }

    /**
     * Avoids overwriting existing non-empty user data unnecessarily.
     */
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
