-- V7: Founder Password Reset OTP table
CREATE TABLE IF NOT EXISTS password_reset_otps (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    email VARCHAR(180) NOT NULL,
    otp_hash VARCHAR(255) NOT NULL,
    expires_at TIMESTAMP NOT NULL,
    resend_available_at TIMESTAMP NOT NULL,
    attempt_count INT NOT NULL DEFAULT 0,
    max_attempts INT NOT NULL DEFAULT 5,
    verified_at TIMESTAMP NULL,
    reset_token_hash VARCHAR(128) NULL,
    used_at TIMESTAMP NULL,
    invalidated BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_pwd_reset_otp_email_created ON password_reset_otps (email, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_pwd_reset_otp_user_invalidated ON password_reset_otps (user_id, invalidated);
