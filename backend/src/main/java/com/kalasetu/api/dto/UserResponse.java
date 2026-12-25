package com.kalasetu.api.dto;

import com.kalasetu.api.entity.User;
import com.kalasetu.api.enums.AuthProvider;
import com.kalasetu.api.enums.UserRole;

import java.time.Instant;
import java.util.List;
import java.util.Set;

public record UserResponse(
        Long id,
        String fullName,
        String email,
        String profilePictureUrl,
        UserRole role,
        UserRole activeRole,
        List<UserRole> availableRoles,
        AuthProvider authProvider,
        boolean emailVerified,
        boolean enabled,
        Instant createdAt,
        Instant updatedAt
) {
    public static UserResponse fromEntity(User user) {
        Set<UserRole> roles = user.getRoles();
        UserRole active = user.getRole() != null
                ? user.getRole()
                : roles.stream().findFirst().orElse(null);
        return fromEntity(user, active, roles);
    }

    public static UserResponse fromEntity(User user, UserRole activeRole, Set<UserRole> availableRoles) {
        List<UserRole> sorted = availableRoles == null
                ? List.of()
                : availableRoles.stream().sorted().toList();
        return new UserResponse(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getProfilePictureUrl(),
                activeRole,
                activeRole,
                sorted,
                user.getAuthProvider(),
                user.isEmailVerified(),
                user.isEnabled(),
                user.getCreatedAt(),
                user.getUpdatedAt()
        );
    }
}
