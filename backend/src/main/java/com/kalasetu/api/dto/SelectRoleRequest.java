package com.kalasetu.api.dto;

import com.kalasetu.api.enums.UserRole;
import jakarta.validation.constraints.NotNull;

public record SelectRoleRequest(
        @NotNull(message = "Role is required (SELLER or BUYER)")
        UserRole role
) {
}
