-- V11: Manual Subscription Requests, Admin Payment Confirmation Audit Trail, and Enquiry Subjects

ALTER TABLE subscriptions
    ADD COLUMN IF NOT EXISTS request_reference VARCHAR(100),
    ADD COLUMN IF NOT EXISTS customer_name VARCHAR(150),
    ADD COLUMN IF NOT EXISTS customer_email VARCHAR(180),
    ADD COLUMN IF NOT EXISTS customer_phone VARCHAR(30),
    ADD COLUMN IF NOT EXISTS gstin VARCHAR(20),
    ADD COLUMN IF NOT EXISTS requested_at TIMESTAMP;

CREATE INDEX IF NOT EXISTS idx_subscriptions_request_ref ON subscriptions(request_reference);
CREATE INDEX IF NOT EXISTS idx_subscriptions_status ON subscriptions(status);

ALTER TABLE payment_transactions
    ADD COLUMN IF NOT EXISTS payment_method VARCHAR(60),
    ADD COLUMN IF NOT EXISTS payment_reference_external VARCHAR(120),
    ADD COLUMN IF NOT EXISTS payment_notes TEXT,
    ADD COLUMN IF NOT EXISTS verified_by_user_id BIGINT,
    ADD COLUMN IF NOT EXISTS verified_by_name VARCHAR(150),
    ADD COLUMN IF NOT EXISTS verified_at TIMESTAMP;

CREATE INDEX IF NOT EXISTS idx_payment_tx_status ON payment_transactions(status);

CREATE TABLE IF NOT EXISTS payment_audit_logs (
    id BIGSERIAL PRIMARY KEY,
    payment_transaction_id BIGINT NOT NULL REFERENCES payment_transactions(id) ON DELETE CASCADE,
    subscription_id BIGINT REFERENCES subscriptions(id) ON DELETE SET NULL,
    action VARCHAR(80) NOT NULL,
    actor_user_id BIGINT REFERENCES users(id) ON DELETE SET NULL,
    actor_name VARCHAR(150),
    details TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_payment_audit_tx ON payment_audit_logs(payment_transaction_id);
CREATE INDEX IF NOT EXISTS idx_payment_audit_created ON payment_audit_logs(created_at DESC);

ALTER TABLE enquiries
    ADD COLUMN IF NOT EXISTS subject VARCHAR(200);
