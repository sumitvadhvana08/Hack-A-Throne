package com.kalasetu.api.security;

import com.kalasetu.api.config.AuthProperties;
import com.kalasetu.api.entity.User;
import com.kalasetu.api.enums.UserRole;
import com.kalasetu.api.service.GoogleAuthService;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.security.web.authentication.AuthenticationSuccessHandler;
import org.springframework.stereotype.Component;
import org.springframework.web.util.UriComponentsBuilder;

import java.io.IOException;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;

/**
 * Completes Google OAuth2 sign-in by issuing a short-lived, single-use opaque code
 * and redirecting to the frontend callback without exposing JWTs in URL parameters.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class OAuth2AuthenticationSuccessHandler implements AuthenticationSuccessHandler {

    private final GoogleAuthService googleAuthService;
    private final OAuth2AuthorizationCodeStore codeStore;
    private final AuthProperties authProperties;

    @Override
    public void onAuthenticationSuccess(
            HttpServletRequest request,
            HttpServletResponse response,
            Authentication authentication
    ) throws IOException {
        try {
            OAuth2User oAuth2User = (OAuth2User) authentication.getPrincipal();
            UserRole requestedRole = readAndClearRoleCookie(request, response);
            GoogleAuthService.GoogleAuthResult result = googleAuthService.authenticateGoogleUserWithRole(oAuth2User, requestedRole);

            String oneTimeCode = codeStore.createCode(result.user().getId(), result.activeRole());
            String redirectUrl = UriComponentsBuilder
                    .fromUriString(authProperties.getFrontendUrl())
                    .path("/auth/callback")
                    .queryParam("code", oneTimeCode)
                    .build()
                    .toUriString();

            response.sendRedirect(redirectUrl);
        } catch (RuntimeException ex) {
            log.warn("Google OAuth2 account processing failed: {}", ex.getMessage());
            String encodedError = URLEncoder.encode(ex.getMessage(), StandardCharsets.UTF_8);
            String redirectUrl = authProperties.getFrontendUrl() + "/auth/callback?error=" + encodedError;
            response.sendRedirect(redirectUrl);
        }
    }

    private UserRole readAndClearRoleCookie(HttpServletRequest request, HttpServletResponse response) {
        UserRole role = null;
        Cookie[] cookies = request.getCookies();
        if (cookies != null) {
            for (Cookie cookie : cookies) {
                if (OAuth2RoleCookieFilter.ROLE_COOKIE_NAME.equals(cookie.getName())) {
                    String val = cookie.getValue();
                    if ("SELLER".equalsIgnoreCase(val)) {
                        role = UserRole.SELLER;
                    } else if ("BUYER".equalsIgnoreCase(val)) {
                        role = UserRole.BUYER;
                    }
                    Cookie clear = new Cookie(OAuth2RoleCookieFilter.ROLE_COOKIE_NAME, "");
                    clear.setPath("/");
                    clear.setHttpOnly(true);
                    clear.setMaxAge(0);
                    response.addCookie(clear);
                    break;
                }
            }
        }
        return role;
    }
}
