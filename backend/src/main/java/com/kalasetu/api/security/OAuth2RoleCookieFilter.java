package com.kalasetu.api.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.lang.NonNull;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

/**
 * Captures the optional ?role=seller|buyer query parameter when initiating Google OAuth2
 * so it survives the external redirect to Google and back to Spring Security's callback.
 * ADMIN is explicitly ignored.
 */
@Component
public class OAuth2RoleCookieFilter extends OncePerRequestFilter {

    public static final String ROLE_COOKIE_NAME = "kalasetu_oauth_role";
    private static final String OAUTH_START_PATH = "/oauth2/authorization/google";

    @Override
    protected void doFilterInternal(
            @NonNull HttpServletRequest request,
            @NonNull HttpServletResponse response,
            @NonNull FilterChain filterChain
    ) throws ServletException, IOException {
        if (OAUTH_START_PATH.equals(request.getRequestURI())) {
            String roleParam = request.getParameter("role");
            if (roleParam != null) {
                String normalized = roleParam.trim().toUpperCase();
                if ("SELLER".equals(normalized) || "BUYER".equals(normalized)) {
                    Cookie cookie = new Cookie(ROLE_COOKIE_NAME, normalized);
                    cookie.setPath("/");
                    cookie.setHttpOnly(true);
                    cookie.setMaxAge(300);
                    cookie.setSecure(request.isSecure());
                    response.addCookie(cookie);
                }
            }
        }
        filterChain.doFilter(request, response);
    }
}
