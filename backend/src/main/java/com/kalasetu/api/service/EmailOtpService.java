package com.kalasetu.api.service;

import com.kalasetu.api.config.AuthProperties;
import com.kalasetu.api.dto.ApiMessageResponse;
import com.kalasetu.api.dto.AuthResponse;
import com.kalasetu.api.dto.LoginRequest;
import com.kalasetu.api.dto.RegisterRequest;
import com.kalasetu.api.dto.SendOtpRequest;
import com.kalasetu.api.dto.UserResponse;
import com.kalasetu.api.dto.VerifyOtpRequest;
import com.kalasetu.api.entity.EmailOtp;
import com.kalasetu.api.entity.User;
import com.kalasetu.api.enums.AuthProvider;
import com.kalasetu.api.enums.OtpPurpose;
import com.kalasetu.api.enums.UserRole;
import com.kalasetu.api.exception.BadRequestException;
import com.kalasetu.api.exception.ConflictException;
import com.kalasetu.api.exception.OtpRateLimitException;
import com.kalasetu.api.exception.UnauthorizedException;
import com.kalasetu.api.repository.EmailOtpRepository;
import com.kalasetu.api.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Optional;

/**
 * Implements secure Email OTP generation, hashing, cooldown/rate limiting,
 * verification attempt caps, and single-use consumption.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class EmailOtpService {

    private static final SecureRandom SECURE_RANDOM = new SecureRandom();
    private static final String GENERIC_SENT_MESSAGE =
            "If the email address is valid, a 6-digit verification code has been sent.";

    private final EmailOtpRepository emailOtpRepository;
    private final UserRepository userRepository;
    private final EmailService emailService;
    private final JwtService jwtService;
    private final PasswordEncoder passwordEncoder;
    private final AuthProperties authProperties;
    private final ProfileService profileService;

    @Transactional
    public java.util.Map<String, Object> register(RegisterRequest request) {
        String email = normalizeEmail(request.email());
        validatePublicRole(request.role());
        if (request.role() == null) {
            throw new BadRequestException("Role is required (SELLER or BUYER).");
        }

        Optional<User> existingOpt = userRepository.findByEmailIgnoreCase(email);
        if (existingOpt.isPresent()) {
            User existing = existingOpt.get();
            if (existing.isEmailVerified()) {
                throw new ConflictException("An account with this email already exists. Please sign in.");
            }
            existing.setFullName(request.fullName().trim());
            existing.setPasswordHash(passwordEncoder.encode(request.password()));
            existing.setRole(request.role());
            if (existing.getAuthProvider() == AuthProvider.GOOGLE) {
                existing.setAuthProvider(AuthProvider.BOTH);
            } else {
                existing.setAuthProvider(AuthProvider.LOCAL);
            }
            userRepository.save(existing);
        } else {
            userRepository.save(User.builder()
                    .fullName(request.fullName().trim())
                    .email(email)
                    .passwordHash(passwordEncoder.encode(request.password()))
                    .role(request.role())
                    .authProvider(AuthProvider.LOCAL)
                    .emailVerified(false)
                    .enabled(true)
                    .build());
        }

        issueAndSendOtp(email, OtpPurpose.REGISTER_VERIFY);

        return java.util.Map.of(
                "requiresOtp", true,
                "email", email,
                "purpose", OtpPurpose.REGISTER_VERIFY.name(),
                "message", "A 6-digit verification code has been sent to " + email + ".",
                "cooldownSeconds", authProperties.getOtp().getResendCooldownSeconds()
        );
    }

    @Transactional
    public java.util.Map<String, Object> login(LoginRequest request) {
        String email = normalizeEmail(request.email());
        User user = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new UnauthorizedException("Invalid email or password."));

        if (!user.isEnabled()) {
            throw new UnauthorizedException("This account has been disabled.");
        }

        if (user.getPasswordHash() == null || user.getPasswordHash().isBlank()) {
            throw new UnauthorizedException("This account uses Google Sign-In. Please click Continue with Google.");
        }

        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw new UnauthorizedException("Invalid email or password.");
        }

        if (!user.isEmailVerified()) {
            issueAndSendOtp(email, OtpPurpose.LOGIN_VERIFY);
            return java.util.Map.of(
                    "requiresOtp", true,
                    "email", email,
                    "purpose", OtpPurpose.LOGIN_VERIFY.name(),
                    "message", "Your email is not verified yet. A fresh 6-digit OTP has been sent to " + email + ".",
                    "cooldownSeconds", authProperties.getOtp().getResendCooldownSeconds()
            );
        }

        if (user.getRole() == UserRole.BUYER) {
            profileService.ensureBuyerProfile(user);
        } else if (user.getRole() == UserRole.SELLER) {
            profileService.ensureArtisanProfile(user);
        }

        String token = jwtService.generateAccessToken(user);
        return java.util.Map.of(
                "requiresOtp", false,
                "accessToken", token,
                "tokenType", "Bearer",
                "expiresInMs", jwtService.getExpirationMs(),
                "needsRoleSelection", user.getRole() == null,
                "user", UserResponse.fromEntity(user)
        );
    }

    @Transactional
    public ApiMessageResponse sendOtp(SendOtpRequest request) {
        String email = normalizeEmail(request.email());
        validatePublicRole(request.role());
        issueAndSendOtp(email, OtpPurpose.REGISTER_VERIFY);

        return ApiMessageResponse.okWithCooldown(
                GENERIC_SENT_MESSAGE,
                authProperties.getOtp().getResendCooldownSeconds()
        );
    }

    private void issueAndSendOtp(String email, OtpPurpose purpose) {
        enforceRateLimitAndCooldown(email);
        emailOtpRepository.invalidateActiveOtpsForEmail(email);

        String otp = generateSixDigitOtp();
        String otpHash = passwordEncoder.encode(otp);
        int expiryMinutes = authProperties.getOtp().getExpirationMinutes();

        EmailOtp entity = EmailOtp.builder()
                .email(email)
                .otpHash(otpHash)
                .purpose(purpose)
                .expiresAt(Instant.now().plus(Duration.ofMinutes(expiryMinutes)))
                .attempts(0)
                .verified(false)
                .used(false)
                .build();
        emailOtpRepository.save(entity);

        emailService.sendOtpEmail(email, otp, expiryMinutes);
    }

    @Transactional
    public ApiMessageResponse resendOtp(SendOtpRequest request) {
        return sendOtp(request);
    }

    @Transactional(noRollbackFor = {BadRequestException.class, UnauthorizedException.class})
    public AuthResponse verifyOtp(VerifyOtpRequest request) {
        String email = normalizeEmail(request.email());
        validatePublicRole(request.role());

        EmailOtp otpEntity = emailOtpRepository
                .findTopByEmailIgnoreCaseAndUsedFalseOrderByCreatedAtDesc(email)
                .orElseThrow(() -> new BadRequestException("Invalid or expired verification code."));

        if (otpEntity.isVerified() || otpEntity.isUsed()) {
            throw new BadRequestException("This verification code has already been used.");
        }

        if (Instant.now().isAfter(otpEntity.getExpiresAt())) {
            otpEntity.setUsed(true);
            emailOtpRepository.save(otpEntity);
            throw new BadRequestException("Verification code has expired. Please request a new one.");
        }

        int maxAttempts = authProperties.getOtp().getMaxAttempts();
        if (otpEntity.getAttempts() >= maxAttempts) {
            otpEntity.setUsed(true);
            emailOtpRepository.save(otpEntity);
            throw new UnauthorizedException("Maximum verification attempts exceeded. Please request a new code.");
        }

        if (!passwordEncoder.matches(request.otp(), otpEntity.getOtpHash())) {
            int nextAttempts = otpEntity.getAttempts() + 1;
            otpEntity.setAttempts(nextAttempts);
            if (nextAttempts >= maxAttempts) {
                otpEntity.setUsed(true);
            }
            emailOtpRepository.save(otpEntity);
            int remaining = Math.max(0, maxAttempts - nextAttempts);
            throw new UnauthorizedException(
                    remaining > 0
                            ? "Invalid verification code. " + remaining + " attempt(s) remaining."
                            : "Maximum verification attempts exceeded. Please request a new code."
            );
        }

        // Single-use: mark verified & used atomically
        otpEntity.setVerified(true);
        otpEntity.setUsed(true);
        emailOtpRepository.save(otpEntity);

        User user = findOrCreateOrLinkUser(email, request.role(), request.fullName());
        if (!user.isEnabled()) {
            throw new UnauthorizedException("This account has been disabled.");
        }
        if (user.getRole() == UserRole.BUYER) {
            profileService.ensureBuyerProfile(user);
        } else if (user.getRole() == UserRole.SELLER) {
            profileService.ensureArtisanProfile(user);
        }

        String token = jwtService.generateAccessToken(user);
        return AuthResponse.of(token, jwtService.getExpirationMs(), UserResponse.fromEntity(user));
    }

    private User findOrCreateOrLinkUser(String email, UserRole requestedRole, String fullName) {
        Optional<User> existingOpt = userRepository.findByEmailIgnoreCase(email);
        if (existingOpt.isPresent()) {
            User existing = existingOpt.get();
            existing.setEmailVerified(true);
            if (existing.getAuthProvider() == AuthProvider.GOOGLE) {
                existing.setAuthProvider(AuthProvider.BOTH);
            }
            if ((existing.getFullName() == null || existing.getFullName().isBlank())
                    && fullName != null && !fullName.isBlank()) {
                existing.setFullName(fullName.trim());
            }
            if (existing.getRole() == null && requestedRole != null) {
                existing.setRole(requestedRole);
            }
            return userRepository.save(existing);
        }

        User newUser = User.builder()
                .email(email)
                .fullName(fullName != null && !fullName.isBlank() ? fullName.trim() : null)
                .role(requestedRole)
                .authProvider(AuthProvider.EMAIL_OTP)
                .emailVerified(true)
                .enabled(true)
                .build();
        return userRepository.save(newUser);
    }

    private void enforceRateLimitAndCooldown(String email) {
        Instant now = Instant.now();
        int cooldownSeconds = authProperties.getOtp().getResendCooldownSeconds();

        emailOtpRepository.findTopByEmailIgnoreCaseOrderByCreatedAtDesc(email).ifPresent(latest -> {
            if (latest.getCreatedAt() == null) {
                return;
            }
            long elapsed = Duration.between(latest.getCreatedAt(), now).getSeconds();
            if (elapsed < cooldownSeconds) {
                long wait = Math.max(1, cooldownSeconds - elapsed);
                throw new OtpRateLimitException(
                        "Please wait " + wait + " seconds before requesting another code.",
                        wait
                );
            }
        });

        int windowMinutes = authProperties.getOtp().getRateLimitWindowMinutes();
        int maxRequests = authProperties.getOtp().getRateLimitMaxRequests();
        Instant windowStart = now.minus(Duration.ofMinutes(windowMinutes));
        long recentCount = emailOtpRepository.countByEmailIgnoreCaseAndCreatedAtAfter(email, windowStart);
        if (recentCount >= maxRequests) {
            throw new OtpRateLimitException(
                    "Too many OTP requests for this email. Please try again later.",
                    windowMinutes * 60L
            );
        }
    }

    private void validatePublicRole(UserRole role) {
        if (role == UserRole.ADMIN) {
            throw new BadRequestException("ADMIN role cannot be assigned through public authentication.");
        }
    }

    private String generateSixDigitOtp() {
        int code = SECURE_RANDOM.nextInt(1_000_000);
        return String.format("%06d", code);
    }

    private String normalizeEmail(String email) {
        return email.trim().toLowerCase();
    }
}
