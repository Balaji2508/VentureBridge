-- V8: Pitch Deck Private Storage Metadata, Access Revocation, and Immutable Audit Logs
ALTER TABLE startup_documents
    ADD COLUMN IF NOT EXISTS uploaded_by_user_id BIGINT REFERENCES users(id),
    ADD COLUMN IF NOT EXISTS storage_provider VARCHAR(30) DEFAULT 'LOCAL_PRIVATE',
    ADD COLUMN IF NOT EXISTS storage_bucket VARCHAR(120),
    ADD COLUMN IF NOT EXISTS storage_object_path VARCHAR(500),
    ADD COLUMN IF NOT EXISTS sha256_checksum VARCHAR(64);

ALTER TABLE pitch_requests
    ADD COLUMN IF NOT EXISTS access_granted_at TIMESTAMP,
    ADD COLUMN IF NOT EXISTS access_revoked_at TIMESTAMP,
    ADD COLUMN IF NOT EXISTS revoked_by_user_id BIGINT REFERENCES users(id),
    ADD COLUMN IF NOT EXISTS revocation_reason TEXT;

CREATE TABLE IF NOT EXISTS pitch_deck_access_logs (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    document_id BIGINT REFERENCES startup_documents(id) ON DELETE SET NULL,
    startup_id BIGINT NOT NULL REFERENCES startups(id) ON DELETE CASCADE,
    actor_user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    actor_role VARCHAR(40) NOT NULL,
    action VARCHAR(50) NOT NULL,
    outcome VARCHAR(20) NOT NULL,
    details TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_pitch_audit_startup ON pitch_deck_access_logs (startup_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_pitch_audit_doc ON pitch_deck_access_logs (document_id, created_at DESC);
