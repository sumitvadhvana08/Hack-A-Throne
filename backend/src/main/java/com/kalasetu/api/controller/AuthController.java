package com.kalasetu.api.controller;

import com.kalasetu.api.dto.ApiMessageResponse;
import com.kalasetu.api.dto.AuthResponse;
import com.kalasetu.api.dto.LoginRequest;
import com.kalasetu.api.dto.OAuthExchangeRequest;
import com.kalasetu.api.dto.RegisterRequest;
import com.kalasetu.api.dto.SelectRoleRequest;
import com.kalasetu.api.dto.SendOtpRequest;
import com.kalasetu.api.dto.UserResponse;
import com.kalasetu.api.dto.VerifyOtpRequest;
import com.kalasetu.api.security.UserPrincipal;
import com.kalasetu.api.service.AuthService;
import com.kalasetu.api.service.EmailOtpService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Phase 1 Authentication REST API: Email OTP + Google OAuth2 code exchange + /me + role selection.
 */
@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final EmailOtpService emailOtpService;
    private final AuthService authService;

    @PostMapping("/register")
    public ResponseEntity<java.util.Map<String, Object>> register(@Valid @RequestBody RegisterRequest request) {
        return ResponseEntity.status(org.springframework.http.HttpStatus.CREATED)
                .body(emailOtpService.register(request));
    }

    @PostMapping("/login")
    public ResponseEntity<java.util.Map<String, Object>> login(@Valid @RequestBody LoginRequest request) {
        return ResponseEntity.ok(emailOtpService.login(request));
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
    public ResponseEntity<AuthResponse> verifyOtp(@Valid @RequestBody VerifyOtpRequest request) {
        return ResponseEntity.ok(emailOtpService.verifyOtp(request));
    }

    @PostMapping("/oauth2/exchange")
    public ResponseEntity<AuthResponse> exchangeOAuthCode(@Valid @RequestBody OAuthExchangeRequest request) {
        return ResponseEntity.ok(authService.exchangeOAuthCode(request.code()));
    }

    @GetMapping("/me")
    public ResponseEntity<UserResponse> getMe(@AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(authService.getCurrentUser(principal.getId()));
    }

    @PostMapping("/role")
    public ResponseEntity<AuthResponse> selectRole(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody SelectRoleRequest request
    ) {
        return ResponseEntity.ok(authService.selectRole(principal.getId(), request.role()));
    }
}
