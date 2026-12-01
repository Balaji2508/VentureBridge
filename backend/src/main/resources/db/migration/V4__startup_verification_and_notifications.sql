-- =========================================================================
-- Flyway Migration V4: Indian Startup Statutory Verification (PostgreSQL)
-- =========================================================================

-- 1. Extend Startups with Indian Entity Verification & Statutory Details
ALTER TABLE startups
    ADD COLUMN IF NOT EXISTS entity_type VARCHAR(100) NULL,
    ADD COLUMN IF NOT EXISTS cin_llpin VARCHAR(50) NULL,
    ADD COLUMN IF NOT EXISTS company_pan VARCHAR(20) NULL,
    ADD COLUMN IF NOT EXISTS incorporation_date DATE NULL,
    ADD COLUMN IF NOT EXISTS registered_address TEXT NULL,
    ADD COLUMN IF NOT EXISTS dpiit_recognition_number VARCHAR(50) NULL,
    ADD COLUMN IF NOT EXISTS dpiit_certificate_url VARCHAR(500) NULL,
    ADD COLUMN IF NOT EXISTS incorporation_certificate_url VARCHAR(500) NULL,
    ADD COLUMN IF NOT EXISTS verification_status VARCHAR(50) NOT NULL DEFAULT 'NOT_SUBMITTED',
    ADD COLUMN IF NOT EXISTS rejection_reason TEXT NULL,
    ADD COLUMN IF NOT EXISTS reviewed_by VARCHAR(100) NULL,
    ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMP NULL;

-- 2. Create Startup Verification History Table
CREATE TABLE IF NOT EXISTS startup_verification_history (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    startup_id BIGINT NOT NULL,
    status VARCHAR(50) NOT NULL,
    notes TEXT NULL,
    reviewed_by VARCHAR(100) NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_verif_startup FOREIGN KEY (startup_id) REFERENCES startups(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_verif_hist_startup ON startup_verification_history(startup_id);
