package com.kalasetu.api.controller;

import com.kalasetu.api.dto.ApiMessageResponse;
import com.kalasetu.api.dto.AuthResponse;
import com.kalasetu.api.dto.LoginRequest;
import com.kalasetu.api.dto.OAuthExchangeRequest;
import com.kalasetu.api.dto.RegisterRequest;
import com.kalasetu.api.dto.SendOtpRequest;
import com.kalasetu.api.dto.UserResponse;
import com.kalasetu.api.dto.VerifyOtpRequest;
import com.kalasetu.api.enums.UserRole;
import com.kalasetu.api.security.UserPrincipal;
import com.kalasetu.api.service.AuthService;
import com.kalasetu.api.service.EmailOtpService;
import com.kalasetu.api.service.RefreshTokenService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Multi-role authentication REST API.
 * Sessions (access JWT + HttpOnly refresh cookie) are bound strictly to ONE active role.
 * There is intentionally NO role-switch endpoint.
 */
@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final EmailOtpService emailOtpService;
    private final AuthService authService;
    private final RefreshTokenService refreshTokenService;

    @PostMapping("/register")
    public ResponseEntity<Map<String, Object>> register(@Valid @RequestBody RegisterRequest request) {
        Map<String, Object> result = emailOtpService.register(request);
        HttpStatus status = "ADD_ROLE_OTP_SENT".equals(result.get("status"))
                ? HttpStatus.OK
                : HttpStatus.CREATED;
        return ResponseEntity.status(status).body(result);
    }

    @PostMapping("/login")
    public ResponseEntity<Map<String, Object>> login(
            @Valid @RequestBody LoginRequest request,
            HttpServletRequest httpRequest,
            HttpServletResponse httpResponse
    ) {
        Map<String, Object> result = new LinkedHashMap<>(emailOtpService.login(request));
        Object rawRefresh = result.remove("_rawRefreshToken");
        if (rawRefresh instanceof String token && !token.isBlank()) {
            refreshTokenService.attachCookie(httpRequest, httpResponse, token);
        }
        return ResponseEntity.ok(result);
    }

    @PostMapping("/otp/send")
    public ResponseEntity<ApiMessageResponse> sendOtp(@Valid @RequestBody SendOtpRequest request) {
        return ResponseEntity.ok(emailOtpService.sendOtp(request));
    }

    @PostMapping("/otp/resend")
    public ResponseEntity<ApiMessageResponse> resendOtp(@Valid @RequestBody SendOtpRequest request) {
        return ResponseEntity.ok(emailOtpService.resendOtp(request));
    }

    @PostMapping("/otp/verify")
    public ResponseEntity<AuthResponse> verifyOtp(
            @Valid @RequestBody VerifyOtpRequest request,
            HttpServletRequest httpRequest,
            HttpServletResponse httpResponse
    ) {
        EmailOtpService.AuthSessionResult session = emailOtpService.verifyOtpWithSession(request);
        if (session.rawRefreshToken() != null) {
            refreshTokenService.attachCookie(httpRequest, httpResponse, session.rawRefreshToken());
        }
        return ResponseEntity.ok(session.response());
    }

    @PostMapping("/oauth2/exchange")
    public ResponseEntity<AuthResponse> exchangeOAuthCode(
            @Valid @RequestBody OAuthExchangeRequest request,
            HttpServletRequest httpRequest,
            HttpServletResponse httpResponse
    ) {
        AuthService.SessionTokens session = authService.exchangeOAuthCodeWithSession(request.code());
        if (session.rawRefreshToken() != null) {
            refreshTokenService.attachCookie(httpRequest, httpResponse, session.rawRefreshToken());
        }
        return ResponseEntity.ok(session.response());
    }

    @PostMapping("/refresh")
    public ResponseEntity<AuthResponse> refresh(
            HttpServletRequest httpRequest,
            HttpServletResponse httpResponse
    ) {
        String rawRefresh = refreshTokenService.extractCookie(httpRequest);
        AuthService.SessionTokens session = authService.refreshSession(rawRefresh);
        refreshTokenService.attachCookie(httpRequest, httpResponse, session.rawRefreshToken());
        return ResponseEntity.ok(session.response());
    }

    @PostMapping("/logout")
    public ResponseEntity<ApiMessageResponse> logout(
            HttpServletRequest httpRequest,
            HttpServletResponse httpResponse
    ) {
        String rawRefresh = refreshTokenService.extractCookie(httpRequest);
        authService.logoutSession(rawRefresh);
        refreshTokenService.clearCookie(httpRequest, httpResponse);
        return ResponseEntity.ok(ApiMessageResponse.ok("Signed out of this session."));
    }

    @GetMapping("/me")
    public ResponseEntity<UserResponse> getMe(@AuthenticationPrincipal UserPrincipal principal) {
        UserRole activeRole = parseActiveRole(principal.getRole());
        return ResponseEntity.ok(authService.getCurrentUser(principal.getId(), activeRole));
    }

    private UserRole parseActiveRole(String role) {
        if (role == null || role.isBlank() || "UNASSIGNED".equalsIgnoreCase(role)) {
            return null;
        }
        try {
            return UserRole.valueOf(role.trim().toUpperCase());
        } catch (IllegalArgumentException ex) {
            return null;
        }
    }
}
