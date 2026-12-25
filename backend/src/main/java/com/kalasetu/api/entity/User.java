package com.kalasetu.api.entity;

import com.kalasetu.api.enums.AuthProvider;
import com.kalasetu.api.enums.UserRole;
import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.OneToMany;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;
import java.util.Collections;
import java.util.EnumSet;
import java.util.HashSet;
import java.util.Set;

/**
 * Core KalaSetu user account shared across Google OAuth2 and Email OTP authentication.
 * Passwords are intentionally omitted because Phase 1 uses passwordless auth only.
 */
@Entity
@Table(
        name = "users",
        uniqueConstraints = {
                @UniqueConstraint(name = "uk_users_email", columnNames = "email"),
                @UniqueConstraint(name = "uk_users_google_id", columnNames = "google_id")
        },
        indexes = {
                @Index(name = "idx_users_email", columnList = "email"),
                @Index(name = "idx_users_google_id", columnList = "google_id")
        }
)
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "full_name", length = 120)
    private String fullName;

    @Column(name = "email", nullable = false, length = 191)
    private String email;

    /**
     * BCrypt password hash for local email+password accounts.
     * Nullable because Google-only accounts have no password.
     */
    @Column(name = "password_hash", length = 255)
    private String passwordHash;

    /**
     * Nullable Google provider subject ("sub"). MySQL allows multiple NULL values
     * under a UNIQUE constraint, ensuring uniqueness whenever present.
     */
    @Column(name = "google_id", length = 128)
    private String googleId;

    @Column(name = "profile_picture_url", length = 512)
    private String profilePictureUrl;

    /**
     * @deprecated Legacy primary role kept for backward compatibility during multi-role migration.
     * Authoritative role assignments live in the user_roles table (roleEntries).
     */
    @Deprecated
    @Enumerated(EnumType.STRING)
    @Column(name = "role", length = 20)
    private UserRole role;

    @OneToMany(mappedBy = "user", fetch = FetchType.EAGER, cascade = CascadeType.ALL, orphanRemoval = true)
    @Builder.Default
    private Set<UserRoleEntry> roleEntries = new HashSet<>();

    @Enumerated(EnumType.STRING)
    @Column(name = "auth_provider", nullable = false, length = 20)
    private AuthProvider authProvider;

    @Column(name = "email_verified", nullable = false)
    @Builder.Default
    private boolean emailVerified = false;

    @Column(name = "enabled", nullable = false)
    @Builder.Default
    private boolean enabled = true;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    public boolean hasRole(UserRole target) {
        if (target == null) return false;
        if (this.roleEntries != null && !this.roleEntries.isEmpty()) {
            return this.roleEntries.stream().anyMatch(e -> e.getRole() == target);
        }
        return this.role == target;
    }

    public Set<UserRole> getRoles() {
        EnumSet<UserRole> out = EnumSet.noneOf(UserRole.class);
        if (this.roleEntries != null && !this.roleEntries.isEmpty()) {
            for (UserRoleEntry entry : this.roleEntries) {
                if (entry.getRole() != null) out.add(entry.getRole());
            }
        } else if (this.role != null) {
            out.add(this.role);
        }
        return Collections.unmodifiableSet(out);
    }

    @PrePersist
    protected void onCreate() {
        Instant now = Instant.now();
        this.createdAt = now;
        this.updatedAt = now;
        if (this.email != null) {
            this.email = this.email.trim().toLowerCase();
        }
    }

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = Instant.now();
        if (this.email != null) {
            this.email = this.email.trim().toLowerCase();
        }
    }
}
