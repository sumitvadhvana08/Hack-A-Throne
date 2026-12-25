package com.kalasetu.api.service;

import com.kalasetu.api.entity.User;
import com.kalasetu.api.enums.AuthProvider;
import com.kalasetu.api.enums.UserRole;
import com.kalasetu.api.exception.BadRequestException;
import com.kalasetu.api.exception.UnauthorizedException;
import com.kalasetu.api.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.core.user.DefaultOAuth2User;
import org.springframework.security.oauth2.core.user.OAuth2User;

import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class GoogleAuthServiceTest {

    @Mock
    private UserRepository userRepository;
    @Mock
    private RoleService roleService;

    private GoogleAuthService googleAuthService;

    @BeforeEach
    void setUp() {
        googleAuthService = new GoogleAuthService(userRepository, roleService);
    }

    private OAuth2User buildGoogleUser(String sub, String email, boolean verified, String name, String picture) {
        return new DefaultOAuth2User(
                List.of(new SimpleGrantedAuthority("ROLE_USER")),
                Map.of(
                        "sub", sub,
                        "email", email,
                        "email_verified", verified,
                        "name", name,
                        "picture", picture
                ),
                "sub"
        );
    }

    @Test
    void newGoogleUser_createsAccountWithNullRoleWhenNotSelected() {
        OAuth2User oAuth2User = buildGoogleUser("sub-1", "new@example.com", true, "Aarav", "https://img/a.png");
        when(userRepository.findByGoogleId("sub-1")).thenReturn(Optional.empty());
        when(userRepository.findByEmailIgnoreCase("new@example.com")).thenReturn(Optional.empty());
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

        User user = googleAuthService.authenticateGoogleUser(oAuth2User, null);

        assertEquals("sub-1", user.getGoogleId());
        assertEquals("new@example.com", user.getEmail());
        assertEquals(AuthProvider.GOOGLE, user.getAuthProvider());
        assertTrue(user.isEmailVerified());
        assertNull(user.getRole());
    }

    @Test
    void existingEmailOtpUser_linksGoogleSafelyWithoutOverwritingName() {
        OAuth2User oAuth2User = buildGoogleUser("sub-2", "meera@example.com", true, "Google Name", "https://img/m.png");
        User existing = User.builder()
                .id(5L)
                .email("meera@example.com")
                .fullName("Meera Devi")
                .role(UserRole.SELLER)
                .authProvider(AuthProvider.EMAIL_OTP)
                .emailVerified(true)
                .enabled(true)
                .build();

        when(userRepository.findByGoogleId("sub-2")).thenReturn(Optional.empty());
        when(userRepository.findByEmailIgnoreCase("meera@example.com")).thenReturn(Optional.of(existing));
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));
        when(roleService.hasRole(existing, UserRole.BUYER)).thenReturn(false);

        GoogleAuthService.GoogleAuthResult result = googleAuthService.authenticateGoogleUserWithRole(oAuth2User, UserRole.BUYER);
        User user = result.user();

        assertEquals(AuthProvider.BOTH, user.getAuthProvider());
        assertEquals("sub-2", user.getGoogleId());
        assertEquals("Meera Devi", user.getFullName());
        assertEquals("https://img/m.png", user.getProfilePictureUrl());
        assertEquals(UserRole.SELLER, user.getRole());
        assertEquals(UserRole.BUYER, result.activeRole());
        org.mockito.Mockito.verify(roleService).addRole(existing, UserRole.BUYER);
    }

    @Test
    void unverifiedGoogleEmail_rejected() {
        OAuth2User oAuth2User = buildGoogleUser("sub-3", "unverified@example.com", false, "Test", "https://img/t.png");
        assertThrows(UnauthorizedException.class, () -> googleAuthService.authenticateGoogleUser(oAuth2User, null));
    }

    @Test
    void adminRole_rejected() {
        OAuth2User oAuth2User = buildGoogleUser("sub-4", "a@example.com", true, "Admin?", "https://img/a.png");
        assertThrows(BadRequestException.class, () -> googleAuthService.authenticateGoogleUser(oAuth2User, UserRole.ADMIN));
    }

    @Test
    void nullOAuth2User_rejected() {
        assertThrows(UnauthorizedException.class, () -> googleAuthService.authenticateGoogleUser(null, UserRole.BUYER));
    }
}
