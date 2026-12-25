package com.kalasetu.api.dto;

import com.kalasetu.api.enums.UserRole;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record LoginRequest(
        @NotBlank(message = "Email is required")
        @Email(message = "Please enter a valid email address")
        @Size(max = 191, message = "Email must be at most 191 characters")
        String email,

        @NotBlank(message = "Password is required")
        @Size(max = 128, message = "Password must be at most 128 characters")
        String password,

        /**
         * Active role requested for this session (SELLER or BUYER).
         * ADMIN cannot be selected through public login.
         */
        UserRole role
) {
    public LoginRequest(String email, String password) {
        this(email, password, null);
    }
}
