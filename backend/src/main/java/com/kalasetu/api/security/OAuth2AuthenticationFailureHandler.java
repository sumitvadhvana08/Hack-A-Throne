package com.kalasetu.api.security;

import com.kalasetu.api.config.AuthProperties;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.web.authentication.AuthenticationFailureHandler;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;

@Slf4j
@Component
@RequiredArgsConstructor
public class OAuth2AuthenticationFailureHandler implements AuthenticationFailureHandler {

    private final AuthProperties authProperties;

    @Override
    public void onAuthenticationFailure(
            HttpServletRequest request,
            HttpServletResponse response,
            AuthenticationException exception
    ) throws IOException {
        log.warn("Google OAuth2 authentication failed: {}", exception.getMessage());
        String msg = URLEncoder.encode(
                "Google authentication failed. Please try again or sign in with Email OTP.",
                StandardCharsets.UTF_8
        );
        response.sendRedirect(authProperties.getFrontendUrl() + "/auth/callback?error=" + msg);
    }
}
