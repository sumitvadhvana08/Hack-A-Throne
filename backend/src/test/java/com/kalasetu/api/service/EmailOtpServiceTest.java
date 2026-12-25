package com.kalasetu.api.service;

import com.kalasetu.api.config.AuthProperties;
import com.kalasetu.api.dto.ApiMessageResponse;
import com.kalasetu.api.dto.AuthResponse;
import com.kalasetu.api.dto.SendOtpRequest;
import com.kalasetu.api.dto.VerifyOtpRequest;
import com.kalasetu.api.entity.EmailOtp;
import com.kalasetu.api.entity.User;
import com.kalasetu.api.enums.AuthProvider;
import com.kalasetu.api.enums.UserRole;
import com.kalasetu.api.exception.BadRequestException;
import com.kalasetu.api.exception.OtpRateLimitException;
import com.kalasetu.api.exception.UnauthorizedException;
import com.kalasetu.api.repository.EmailOtpRepository;
import com.kalasetu.api.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.Duration;
import java.time.Instant;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class EmailOtpServiceTest {

    @Mock
    private EmailOtpRepository emailOtpRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private EmailService emailService;
    @Mock
    private JwtService jwtService;
    @Mock
    private RoleService roleService;
    @Mock
    private RefreshTokenService refreshTokenService;

    private PasswordEncoder passwordEncoder;
    private AuthProperties authProperties;
    private EmailOtpService emailOtpService;

    @BeforeEach
    void setUp() {
        passwordEncoder = new BCryptPasswordEncoder(4);
        authProperties = new AuthProperties();
        emailOtpService = new EmailOtpService(
                emailOtpRepository,
                userRepository,
                emailService,
                jwtService,
                passwordEncoder,
                authProperties,
                roleService,
                refreshTokenService
        );
    }

    @Test
    void sendOtp_validEmail_storesHashedOtpAndSendsEmail() {
        when(emailOtpRepository.findTopByEmailIgnoreCaseOrderByCreatedAtDesc("user@example.com"))
                .thenReturn(Optional.empty());
        when(emailOtpRepository.countByEmailIgnoreCaseAndCreatedAtAfter(anyString(), any()))
                .thenReturn(0L);

        ApiMessageResponse res = emailOtpService.sendOtp(
                new SendOtpRequest("User@Example.com", UserRole.SELLER, "Meera Devi")
        );

        assertTrue(res.success());
        assertEquals(60L, res.cooldownSeconds());
        verify(emailOtpRepository).invalidateActiveOtpsForEmail("user@example.com");

        ArgumentCaptor<EmailOtp> otpCaptor = ArgumentCaptor.forClass(EmailOtp.class);
        verify(emailOtpRepository).save(otpCaptor.capture());
        ArgumentCaptor<String> sentCodeCaptor = ArgumentCaptor.forClass(String.class);
        verify(emailService).sendOtpEmail(eq("user@example.com"), sentCodeCaptor.capture(), eq(5));

        String rawOtp = sentCodeCaptor.getValue();
        assertTrue(rawOtp.matches("^\\d{6}$"));
        assertNotEquals(rawOtp, otpCaptor.getValue().getOtpHash());
        assertTrue(passwordEncoder.matches(rawOtp, otpCaptor.getValue().getOtpHash()));
    }

    @Test
    void sendOtp_beforeCooldown_throwsRateLimit() {
        EmailOtp recent = EmailOtp.builder()
                .email("user@example.com")
                .createdAt(Instant.now().minusSeconds(20))
                .build();
        when(emailOtpRepository.findTopByEmailIgnoreCaseOrderByCreatedAtDesc("user@example.com"))
                .thenReturn(Optional.of(recent));

        assertThrows(OtpRateLimitException.class, () ->
                emailOtpService.sendOtp(new SendOtpRequest("user@example.com", UserRole.BUYER, null))
        );
        verify(emailService, never()).sendOtpEmail(anyString(), anyString(), anyInt());
    }

    @Test
    void sendOtp_adminRole_rejected() {
        assertThrows(BadRequestException.class, () ->
                emailOtpService.sendOtp(new SendOtpRequest("admin@example.com", UserRole.ADMIN, null))
        );
    }

    @Test
    void verifyOtp_correctOtp_authenticatesAndMarksUsed() {
        EmailOtp otp = EmailOtp.builder()
                .id(1L)
                .email("user@example.com")
                .otpHash(passwordEncoder.encode("654321"))
                .expiresAt(Instant.now().plus(Duration.ofMinutes(4)))
                .attempts(0)
                .verified(false)
                .used(false)
                .build();

        User savedUser = User.builder()
                .id(10L)
                .email("user@example.com")
                .fullName("Meera Devi")
                .role(UserRole.SELLER)
                .authProvider(AuthProvider.EMAIL_OTP)
                .emailVerified(true)
                .enabled(true)
                .build();

        when(emailOtpRepository.findTopByEmailIgnoreCaseAndUsedFalseOrderByCreatedAtDesc("user@example.com"))
                .thenReturn(Optional.of(otp));
        when(userRepository.findByEmailIgnoreCase("user@example.com")).thenReturn(Optional.empty());
        when(userRepository.save(any(User.class))).thenReturn(savedUser);
        when(roleService.getRoles(savedUser)).thenReturn(java.util.Set.of(UserRole.SELLER));
        when(jwtService.generateAccessToken(savedUser, UserRole.SELLER)).thenReturn("jwt-token");
        when(refreshTokenService.issueRefreshToken(savedUser, UserRole.SELLER)).thenReturn("raw-refresh");
        when(jwtService.getExpirationMs()).thenReturn(3600000L);

        AuthResponse response = emailOtpService.verifyOtp(
                new VerifyOtpRequest("user@example.com", "654321", UserRole.SELLER, "Meera Devi")
        );

        assertEquals("jwt-token", response.accessToken());
        assertTrue(otp.isVerified());
        assertTrue(otp.isUsed());
        assertEquals(UserRole.SELLER, response.user().activeRole());
        verify(roleService).addRole(savedUser, UserRole.SELLER);
    }

    @Test
    void verifyOtp_incorrectOtp_incrementsAttemptsAndRejects() {
        EmailOtp otp = EmailOtp.builder()
                .id(1L)
                .email("user@example.com")
                .otpHash(passwordEncoder.encode("654321"))
                .expiresAt(Instant.now().plus(Duration.ofMinutes(4)))
                .attempts(4)
                .verified(false)
                .used(false)
                .build();

        when(emailOtpRepository.findTopByEmailIgnoreCaseAndUsedFalseOrderByCreatedAtDesc("user@example.com"))
                .thenReturn(Optional.of(otp));

        assertThrows(UnauthorizedException.class, () ->
                emailOtpService.verifyOtp(new VerifyOtpRequest("user@example.com", "000000", UserRole.SELLER, null))
        );
        assertEquals(5, otp.getAttempts());
        assertTrue(otp.isUsed());
    }

    @Test
    void verifyOtp_expiredOtp_throwsBadRequest() {
        EmailOtp otp = EmailOtp.builder()
                .id(1L)
                .email("user@example.com")
                .otpHash(passwordEncoder.encode("654321"))
                .expiresAt(Instant.now().minusSeconds(10))
                .attempts(0)
                .verified(false)
                .used(false)
                .build();

        when(emailOtpRepository.findTopByEmailIgnoreCaseAndUsedFalseOrderByCreatedAtDesc("user@example.com"))
                .thenReturn(Optional.of(otp));

        assertThrows(BadRequestException.class, () ->
                emailOtpService.verifyOtp(new VerifyOtpRequest("user@example.com", "654321", UserRole.SELLER, null))
        );
        assertTrue(otp.isUsed());
    }

    @Test
    void verifyOtp_existingGoogleUser_linksProviderToBoth() {
        EmailOtp otp = EmailOtp.builder()
                .email("linked@example.com")
                .otpHash(passwordEncoder.encode("112233"))
                .expiresAt(Instant.now().plus(Duration.ofMinutes(5)))
                .attempts(0)
                .verified(false)
                .used(false)
                .build();

        User existingGoogle = User.builder()
                .id(20L)
                .email("linked@example.com")
                .googleId("google-sub-123")
                .fullName("Existing Name")
                .role(UserRole.BUYER)
                .authProvider(AuthProvider.GOOGLE)
                .emailVerified(true)
                .enabled(true)
                .build();

        when(emailOtpRepository.findTopByEmailIgnoreCaseAndUsedFalseOrderByCreatedAtDesc("linked@example.com"))
                .thenReturn(Optional.of(otp));
        when(userRepository.findByEmailIgnoreCase("linked@example.com")).thenReturn(Optional.of(existingGoogle));
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));
        when(roleService.getRoles(existingGoogle)).thenReturn(java.util.Set.of(UserRole.BUYER, UserRole.SELLER));
        when(jwtService.generateAccessToken(any(), eq(UserRole.SELLER))).thenReturn("jwt-linked");
        when(refreshTokenService.issueRefreshToken(any(), eq(UserRole.SELLER))).thenReturn("raw-refresh-2");
        when(jwtService.getExpirationMs()).thenReturn(3600000L);

        AuthResponse res = emailOtpService.verifyOtp(
                new VerifyOtpRequest("linked@example.com", "112233", UserRole.SELLER, "Ignored New Name")
        );

        assertEquals(AuthProvider.BOTH, res.user().authProvider());
        assertEquals("Existing Name", res.user().fullName());
        assertEquals(UserRole.SELLER, res.user().activeRole());
        assertTrue(res.user().availableRoles().contains(UserRole.BUYER));
        assertTrue(res.user().availableRoles().contains(UserRole.SELLER));
        verify(roleService).addRole(existingGoogle, UserRole.SELLER);
    }
}
