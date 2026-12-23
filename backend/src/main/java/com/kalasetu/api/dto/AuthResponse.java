package com.kalasetu.api.dto;

public record AuthResponse(
        String accessToken,
        String tokenType,
        long expiresInMs,
        boolean needsRoleSelection,
        UserResponse user
) {
    public static AuthResponse of(String accessToken, long expiresInMs, UserResponse user) {
        return new AuthResponse(
                accessToken,
                "Bearer",
                expiresInMs,
                user.role() == null,
                user
        );
    }
}
