package com.kalasetu.api.dto;

import com.kalasetu.api.enums.UserRole;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record VerifyOtpRequest(
        @NotBlank(message = "Email is required")
        @Email(message = "Please enter a valid email address")
        @Size(max = 191, message = "Email must be at most 191 characters")
        String email,

        @NotBlank(message = "OTP is required")
        @Pattern(regexp = "^\\d{6}$", message = "OTP must be a 6-digit number")
        String otp,

        /**
         * Optional role selected on the frontend (SELLER or BUYER).
         * Ignored if the user already has a role assigned. ADMIN is forbidden.
         */
        UserRole role,

        @Size(max = 120, message = "Full name must be at most 120 characters")
        String fullName
) {
}
