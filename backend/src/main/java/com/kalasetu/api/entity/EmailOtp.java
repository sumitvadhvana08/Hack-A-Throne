package com.kalasetu.api.entity;

import com.kalasetu.api.enums.OtpPurpose;
import com.kalasetu.api.enums.UserRole;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

/**
 * Stores hashed one-time passcodes for email verification / passwordless login.
 * Plaintext OTP values are never persisted or logged.
 */
@Entity
@Table(
        name = "email_otps",
        indexes = {
                @Index(name = "idx_email_otps_email_created", columnList = "email, created_at"),
                @Index(name = "idx_email_otps_email_active", columnList = "email, used, expires_at")
        }
)
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class EmailOtp {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "email", nullable = false, length = 191)
    private String email;

    @Column(name = "otp_hash", nullable = false, length = 255)
    private String otpHash;

    @Enumerated(EnumType.STRING)
    @Column(name = "purpose", length = 32)
    private OtpPurpose purpose;

    /**
     * Role bound to this OTP at issue time (used by REGISTER_VERIFY / ADD_ROLE)
     * so clients cannot tamper with the role during verification.
     */
    @Enumerated(EnumType.STRING)
    @Column(name = "pending_role", length = 20)
    private UserRole pendingRole;

    @Column(name = "expires_at", nullable = false)
    private Instant expiresAt;

    @Column(name = "attempts", nullable = false)
    @Builder.Default
    private int attempts = 0;

    @Column(name = "verified", nullable = false)
    @Builder.Default
    private boolean verified = false;

    @Column(name = "used", nullable = false)
    @Builder.Default
    private boolean used = false;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist
    protected void onCreate() {
        this.createdAt = Instant.now();
        if (this.email != null) {
            this.email = this.email.trim().toLowerCase();
        }
    }
}
