package com.kalasetu.api.dto;

import com.kalasetu.api.enums.UserRole;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record SendOtpRequest(
        @NotBlank(message = "Email is required")
        @Email(message = "Please enter a valid email address")
        @Size(max = 191, message = "Email must be at most 191 characters")
        String email,

        /**
         * Optional role selected on the frontend (SELLER or BUYER).
         * ADMIN is rejected by the service layer.
         */
        UserRole role,

        /**
         * Optional full name provided during signup.
         */
        @Size(max = 120, message = "Full name must be at most 120 characters")
        String fullName
) {
}
