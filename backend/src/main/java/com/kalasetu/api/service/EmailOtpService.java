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
import com.kalasetu.api.exception.ForbiddenException;
import com.kalasetu.api.exception.OtpRateLimitException;
import com.kalasetu.api.exception.UnauthorizedException;
import com.kalasetu.api.repository.EmailOtpRepository;
import com.kalasetu.api.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

/**
 * Implements multi-role registration, login, and secure Email OTP verification.
 * - One users row per normalized email, one password, multiple roles in user_roles.
 * - Existing verified accounts NEVER have their password overwritten during register.
 * - Adding a second role strictly requires OTP ownership proof (ADD_ROLE, 10-min expiry, pendingRole bound in DB).
 * - Session tokens (access JWT + refresh token) are bound strictly to ONE active role.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class EmailOtpService {

    private static final SecureRandom SECURE_RANDOM = new SecureRandom();
    private static final int ADD_ROLE_EXPIRY_MINUTES = 10;
    private static final String GENERIC_SENT_MESSAGE =
            "If the email address is valid, a 6-digit verification code has been sent.";

    private final EmailOtpRepository emailOtpRepository;
    private final UserRepository userRepository;
    private final EmailService emailService;
    private final JwtService jwtService;
    private final PasswordEncoder passwordEncoder;
    private final AuthProperties authProperties;
    private final RoleService roleService;
    private final RefreshTokenService refreshTokenService;

    public record AuthSessionResult(AuthResponse response, String rawRefreshToken) {}

    @Transactional
    public Map<String, Object> register(RegisterRequest request) {
        String email = normalizeEmail(request.email());
        UserRole requestedRole = request.role();
        validatePublicRole(requestedRole);
        if (requestedRole == null) {
            throw new BadRequestException("Role is required (SELLER or BUYER).");
        }

        Optional<User> existingOpt = userRepository.findByEmailIgnoreCase(email);
        if (existingOpt.isPresent()) {
            User existing = existingOpt.get();
            if (existing.isEmailVerified()) {
                if (roleService.hasRole(existing, requestedRole)) {
                    String roleLabel = formatRoleLabel(requestedRole);
                    throw new ConflictException(
                            "You already have a " + roleLabel + " account with this email. Please sign in."
                    );
                }
                // DO NOT touch existing passwordHash or fullName — ownership must be proven via OTP
                issueAndSendOtp(email, OtpPurpose.ADD_ROLE, requestedRole, ADD_ROLE_EXPIRY_MINUTES);
                String masked = maskEmail(email);
                Map<String, Object> res = new LinkedHashMap<>();
                res.put("status", "ADD_ROLE_OTP_SENT");
                res.put("requiresOtp", true);
                res.put("email", masked);
                res.put("purpose", OtpPurpose.ADD_ROLE.name());
                res.put("role", requestedRole.name());
                res.put("message", "Verification code sent to " + masked + " to add a " + formatRoleLabel(requestedRole) + " account.");
                res.put("cooldownSeconds", authProperties.getOtp().getResendCooldownSeconds());
                return res;
            }

            // Unverified row: keep existing passwordHash untouched if already set (prevents pre-verify takeover)
            if (existing.getPasswordHash() == null || existing.getPasswordHash().isBlank()) {
                existing.setPasswordHash(passwordEncoder.encode(request.password()));
            }
            if ((existing.getFullName() == null || existing.getFullName().isBlank())
                    && request.fullName() != null && !request.fullName().isBlank()) {
                existing.setFullName(request.fullName().trim());
            }
            existing.setRole(requestedRole);
            userRepository.save(existing);
        } else {
            try {
                userRepository.saveAndFlush(User.builder()
                        .fullName(request.fullName().trim())
                        .email(email)
                        .passwordHash(passwordEncoder.encode(request.password()))
                        .role(requestedRole)
                        .authProvider(AuthProvider.LOCAL)
                        .emailVerified(false)
                        .enabled(true)
                        .build());
            } catch (DataIntegrityViolationException ex) {
                // Concurrent register for the same email — reject cleanly without creating a duplicate row
                User raced = userRepository.findByEmailIgnoreCase(email).orElse(null);
                if (raced != null && raced.isEmailVerified() && roleService.hasRole(raced, requestedRole)) {
                    throw new ConflictException(
                            "You already have a " + formatRoleLabel(requestedRole) + " account with this email. Please sign in."
                    );
                }
                throw new ConflictException("An account registration for this email is already in progress. Please try again.");
            }
        }

        issueAndSendOtp(email, OtpPurpose.REGISTER_VERIFY, requestedRole, authProperties.getOtp().getExpirationMinutes());

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("status", "REGISTER_OTP_SENT");
        res.put("requiresOtp", true);
        res.put("email", email);
        res.put("purpose", OtpPurpose.REGISTER_VERIFY.name());
        res.put("role", requestedRole.name());
        res.put("message", "A 6-digit verification code has been sent to " + email + ".");
        res.put("cooldownSeconds", authProperties.getOtp().getResendCooldownSeconds());
        return res;
    }

    @Transactional
    public Map<String, Object> login(LoginRequest request) {
        String email = normalizeEmail(request.email());
        UserRole requestedRole = request.role();
        validatePublicRole(requestedRole);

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
            UserRole pendingRole = requestedRole != null ? requestedRole : user.getRole();
            issueAndSendOtp(email, OtpPurpose.LOGIN_VERIFY, pendingRole, authProperties.getOtp().getExpirationMinutes());
            Map<String, Object> otpRes = new LinkedHashMap<>();
            otpRes.put("requiresOtp", true);
            otpRes.put("email", email);
            otpRes.put("purpose", OtpPurpose.LOGIN_VERIFY.name());
            otpRes.put("message", "Your email is not verified yet. A fresh 6-digit OTP has been sent to " + email + ".");
            otpRes.put("cooldownSeconds", authProperties.getOtp().getResendCooldownSeconds());
            return otpRes;
        }

        UserRole activeRole;
        if (requestedRole != null) {
            if (!roleService.hasRole(user, requestedRole)) {
                String label = formatRoleLabel(requestedRole);
                throw new ForbiddenException(
                        "ROLE_NOT_ADDED",
                        "You don't have a " + label + " account yet. Create one to continue."
                );
            }
            activeRole = requestedRole;
        } else {
            // Backward-compatible fallback for legacy callers that omit role
            activeRole = user.getRole() != null
                    ? user.getRole()
                    : roleService.getRoles(user).stream().findFirst().orElse(null);
        }

        if (activeRole == UserRole.BUYER || activeRole == UserRole.SELLER) {
            roleService.ensureProfileForRole(user, activeRole);
        }

        String accessToken = jwtService.generateAccessToken(user, activeRole);
        String rawRefresh = activeRole != null
                ? refreshTokenService.issueRefreshToken(user, activeRole)
                : null;
        Set<UserRole> availableRoles = roleService.getRoles(user);

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("requiresOtp", false);
        res.put("accessToken", accessToken);
        res.put("tokenType", "Bearer");
        res.put("expiresInMs", jwtService.getExpirationMs());
        res.put("needsRoleSelection", activeRole == null);
        res.put("user", UserResponse.fromEntity(user, activeRole, availableRoles));
        if (rawRefresh != null) {
            res.put("_rawRefreshToken", rawRefresh);
        }
        return res;
    }

    @Transactional
    public ApiMessageResponse sendOtp(SendOtpRequest request) {
        String email = normalizeEmail(request.email());
        validatePublicRole(request.role());
        issueAndSendOtp(email, OtpPurpose.REGISTER_VERIFY, request.role(), authProperties.getOtp().getExpirationMinutes());

        return ApiMessageResponse.okWithCooldown(
                GENERIC_SENT_MESSAGE,
                authProperties.getOtp().getResendCooldownSeconds()
        );
    }

    private void issueAndSendOtp(String email, OtpPurpose purpose, UserRole pendingRole, int expiryMinutes) {
        enforceRateLimitAndCooldown(email);
        emailOtpRepository.invalidateActiveOtpsForEmail(email);

        String otp = generateSixDigitOtp();
        String otpHash = passwordEncoder.encode(otp);

        EmailOtp entity = EmailOtp.builder()
                .email(email)
                .otpHash(otpHash)
                .purpose(purpose)
                .pendingRole(pendingRole)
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
        String email = normalizeEmail(request.email());
        validatePublicRole(request.role());
        Optional<EmailOtp> prev = emailOtpRepository.findTopByEmailIgnoreCaseOrderByCreatedAtDesc(email);
        OtpPurpose purpose = prev.map(EmailOtp::getPurpose).orElse(OtpPurpose.REGISTER_VERIFY);
        UserRole pendingRole = prev.map(EmailOtp::getPendingRole).orElse(request.role());
        int expiry = purpose == OtpPurpose.ADD_ROLE
                ? ADD_ROLE_EXPIRY_MINUTES
                : authProperties.getOtp().getExpirationMinutes();
        issueAndSendOtp(email, purpose, pendingRole, expiry);
        return ApiMessageResponse.okWithCooldown(
                GENERIC_SENT_MESSAGE,
                authProperties.getOtp().getResendCooldownSeconds()
        );
    }

    @Transactional(noRollbackFor = {BadRequestException.class, UnauthorizedException.class})
    public AuthSessionResult verifyOtpWithSession(VerifyOtpRequest request) {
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

        // Strictly use the role bound to the OTP record (never trust client tampering at verify time)
        UserRole boundRole = otpEntity.getPendingRole() != null ? otpEntity.getPendingRole() : request.role();
        validatePublicRole(boundRole);

        User user;
        UserRole activeRole;
        if (otpEntity.getPurpose() == OtpPurpose.ADD_ROLE) {
            if (boundRole == null) {
                throw new BadRequestException("No role is bound to this verification code.");
            }
            user = userRepository.findByEmailIgnoreCase(email)
                    .orElseThrow(() -> new BadRequestException("Account not found for role addition."));
            if (!user.isEnabled()) {
                throw new UnauthorizedException("This account has been disabled.");
            }
            roleService.addRole(user, boundRole);
            activeRole = boundRole;
        } else {
            user = findOrCreateOrLinkUser(email, boundRole, request.fullName());
            if (!user.isEnabled()) {
                throw new UnauthorizedException("This account has been disabled.");
            }
            activeRole = boundRole != null ? boundRole : user.getRole();
            if (activeRole == UserRole.BUYER || activeRole == UserRole.SELLER) {
                roleService.addRole(user, activeRole);
            } else if (activeRole == null) {
                activeRole = roleService.getRoles(user).stream().findFirst().orElse(null);
            }
        }

        Set<UserRole> availableRoles = roleService.getRoles(user);
        String accessToken = jwtService.generateAccessToken(user, activeRole);
        String rawRefresh = activeRole != null
                ? refreshTokenService.issueRefreshToken(user, activeRole)
                : null;
        AuthResponse response = AuthResponse.of(
                accessToken,
                jwtService.getExpirationMs(),
                UserResponse.fromEntity(user, activeRole, availableRoles)
        );
        return new AuthSessionResult(response, rawRefresh);
    }

    @Transactional(noRollbackFor = {BadRequestException.class, UnauthorizedException.class})
    public AuthResponse verifyOtp(VerifyOtpRequest request) {
        return verifyOtpWithSession(request).response();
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

        return userRepository.save(User.builder()
                .email(email)
                .fullName(fullName != null && !fullName.isBlank() ? fullName.trim() : null)
                .role(requestedRole)
                .authProvider(AuthProvider.EMAIL_OTP)
                .emailVerified(true)
                .enabled(true)
                .build());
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

    private String formatRoleLabel(UserRole role) {
        return role == UserRole.SELLER ? "Seller" : "Buyer";
    }

    static String maskEmail(String email) {
        int at = email.indexOf('@');
        if (at <= 0) return "***";
        String first = email.substring(0, 1);
        return first + "***" + email.substring(at);
    }

    private String generateSixDigitOtp() {
        int code = SECURE_RANDOM.nextInt(1_000_000);
        return String.format("%06d", code);
    }

    private String normalizeEmail(String email) {
        return email.trim().toLowerCase();
    }
}
