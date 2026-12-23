package com.kalasetu.api.dto;

import com.kalasetu.api.entity.User;
import com.kalasetu.api.enums.AuthProvider;
import com.kalasetu.api.enums.UserRole;

import java.time.Instant;

public record UserResponse(
        Long id,
        String fullName,
        String email,
        String profilePictureUrl,
        UserRole role,
        AuthProvider authProvider,
        boolean emailVerified,
        boolean enabled,
        Instant createdAt,
        Instant updatedAt
) {
    public static UserResponse fromEntity(User user) {
        return new UserResponse(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getProfilePictureUrl(),
                user.getRole(),
                user.getAuthProvider(),
                user.isEmailVerified(),
                user.isEnabled(),
                user.getCreatedAt(),
                user.getUpdatedAt()
        );
    }
}
