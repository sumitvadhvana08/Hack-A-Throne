package com.kalasetu.api.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.kalasetu.api.config.CorsConfig;
import com.kalasetu.api.config.SecurityConfig;
import com.kalasetu.api.dto.ApiMessageResponse;
import com.kalasetu.api.dto.SendOtpRequest;
import com.kalasetu.api.exception.UnauthorizedException;
import com.kalasetu.api.security.CustomUserDetailsService;
import com.kalasetu.api.security.JwtAuthenticationFilter;
import com.kalasetu.api.security.OAuth2AuthenticationFailureHandler;
import com.kalasetu.api.security.OAuth2AuthenticationSuccessHandler;
import com.kalasetu.api.security.OAuth2RoleCookieFilter;
import com.kalasetu.api.service.AuthService;
import com.kalasetu.api.service.EmailOtpService;
import com.kalasetu.api.service.JwtService;
import com.kalasetu.api.service.RefreshTokenService;
import com.kalasetu.api.service.ai.LocalImageStorageService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(AuthController.class)
@Import({
        SecurityConfig.class,
        CorsConfig.class,
        LocalImageStorageService.class,
        JwtAuthenticationFilter.class,
        OAuth2RoleCookieFilter.class
})
class AuthControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockitoBean
    private EmailOtpService emailOtpService;
    @MockitoBean
    private AuthService authService;
    @MockitoBean
    private RefreshTokenService refreshTokenService;
    @MockitoBean
    private JwtService jwtService;
    @MockitoBean
    private CustomUserDetailsService userDetailsService;
    @MockitoBean
    private OAuth2AuthenticationSuccessHandler oAuth2SuccessHandler;
    @MockitoBean
    private OAuth2AuthenticationFailureHandler oAuth2FailureHandler;

    @Test
    void sendOtp_validEmail_returnsOk() throws Exception {
        when(emailOtpService.sendOtp(any(SendOtpRequest.class)))
                .thenReturn(ApiMessageResponse.okWithCooldown("Code sent", 60));

        mockMvc.perform(post("/api/auth/otp/send")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"user@example.com\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.cooldownSeconds").value(60));
    }

    @Test
    void sendOtp_invalidEmail_returnsBadRequest() throws Exception {
        mockMvc.perform(post("/api/auth/otp/send")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"not-an-email\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.email").exists());
    }

    @Test
    void getMe_unauthenticated_returnsUnauthorized() throws Exception {
        mockMvc.perform(get("/api/auth/me"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void exchangeOAuthCode_invalidCode_returnsUnauthorized() throws Exception {
        when(authService.exchangeOAuthCodeWithSession("bad-code"))
                .thenThrow(new UnauthorizedException("Invalid or expired Google sign-in code."));

        mockMvc.perform(post("/api/auth/oauth2/exchange")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(java.util.Map.of("code", "bad-code"))))
                .andExpect(status().isUnauthorized());
    }
}
