-- Phase 1 reference SQL migration (auto-applied in dev by Hibernate ddl-auto=update
-- + UserRoleMigrationRunner). Safe to run manually on MySQL 8 — fully idempotent.

CREATE TABLE IF NOT EXISTS user_roles (
    id BIGINT NOT NULL AUTO_INCREMENT,
    user_id BIGINT NOT NULL,
    role VARCHAR(20) NOT NULL,
    created_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    CONSTRAINT uk_user_roles_user_role UNIQUE (user_id, role),
    CONSTRAINT fk_user_roles_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    INDEX idx_user_roles_user_id (user_id)
);

CREATE TABLE IF NOT EXISTS refresh_tokens (
    id BIGINT NOT NULL AUTO_INCREMENT,
    user_id BIGINT NOT NULL,
    token_hash VARCHAR(128) NOT NULL,
    active_role VARCHAR(20) NOT NULL,
    expires_at TIMESTAMP(6) NOT NULL,
    revoked BIT(1) NOT NULL DEFAULT b'0',
    created_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    PRIMARY KEY (id),
    CONSTRAINT uk_refresh_tokens_hash UNIQUE (token_hash),
    CONSTRAINT fk_refresh_tokens_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    INDEX idx_refresh_tokens_user_revoked (user_id, revoked),
    INDEX idx_refresh_tokens_expires (expires_at)
);

-- Run only if Hibernate ddl-auto=update has not already added email_otps.pending_role
ALTER TABLE email_otps
    ADD COLUMN pending_role VARCHAR(20) NULL;

-- Backfill existing single-column users.role into user_roles (keeps users.role as deprecated primary role)
INSERT IGNORE INTO user_roles (user_id, role, created_at)
SELECT id, role, NOW(6)
FROM users
WHERE role IS NOT NULL;
