-- =========================================================================
-- Flyway Migration V6: Support Tickets, Pitch Deck Versioning, Startup Lifecycle & Startup Subscriptions
-- =========================================================================

-- 1. Help & Support Tickets (Founder, Investor, Customer -> Admin)
CREATE TABLE IF NOT EXISTS support_tickets (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    reference_id VARCHAR(50) NOT NULL UNIQUE,
    requester_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    requester_role VARCHAR(30) NOT NULL,
    category VARCHAR(60) NOT NULL,
    subject VARCHAR(200) NOT NULL,
    description TEXT NOT NULL,
    attachment_url VARCHAR(500),
    attachment_name VARCHAR(255),
    status VARCHAR(40) NOT NULL DEFAULT 'OPEN',
    assigned_admin_id BIGINT REFERENCES users(id) ON DELETE SET NULL,
    admin_notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_support_tickets_requester ON support_tickets(requester_id);
CREATE INDEX IF NOT EXISTS idx_support_tickets_status ON support_tickets(status);
CREATE INDEX IF NOT EXISTS idx_support_tickets_updated ON support_tickets(updated_at DESC);

CREATE TABLE IF NOT EXISTS support_ticket_messages (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    ticket_id BIGINT NOT NULL REFERENCES support_tickets(id) ON DELETE CASCADE,
    sender_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    sender_role VARCHAR(30) NOT NULL,
    message TEXT NOT NULL,
    attachment_url VARCHAR(500),
    attachment_name VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_support_msg_ticket ON support_ticket_messages(ticket_id);

-- 2. Enhance Reports / Complaints metadata cleanly
ALTER TABLE reports ADD COLUMN IF NOT EXISTS reference_id VARCHAR(50);
ALTER TABLE reports ADD COLUMN IF NOT EXISTS category VARCHAR(60) DEFAULT 'COMPLAINT';
ALTER TABLE reports ADD COLUMN IF NOT EXISTS admin_notes TEXT;
ALTER TABLE reports ADD COLUMN IF NOT EXISTS admin_response TEXT;

-- 3. Startup Lifecycle Status (ACTIVE, INACTIVE, DELETED)
ALTER TABLE startups ADD COLUMN IF NOT EXISTS status VARCHAR(30) DEFAULT 'ACTIVE';
ALTER TABLE startups ADD COLUMN IF NOT EXISTS deactivated_at TIMESTAMP;
ALTER TABLE startups ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP;
UPDATE startups SET status = 'ACTIVE' WHERE status IS NULL;

-- 4. Pitch Deck & Document Metadata + Versioning
ALTER TABLE startup_documents ADD COLUMN IF NOT EXISTS description TEXT;
ALTER TABLE startup_documents ADD COLUMN IF NOT EXISTS original_filename VARCHAR(255);
ALTER TABLE startup_documents ADD COLUMN IF NOT EXISTS content_type VARCHAR(100);
ALTER TABLE startup_documents ADD COLUMN IF NOT EXISTS version_number INT DEFAULT 1;
ALTER TABLE startup_documents ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT TRUE;
ALTER TABLE startup_documents ADD COLUMN IF NOT EXISTS archived_at TIMESTAMP;
ALTER TABLE startup_documents ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;
UPDATE startup_documents SET version_number = 1 WHERE version_number IS NULL;
UPDATE startup_documents SET is_active = TRUE WHERE is_active IS NULL;

-- 5. Startup-Scoped Subscriptions & Payment Transactions
ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS startup_id BIGINT;
ALTER TABLE payment_transactions ADD COLUMN IF NOT EXISTS startup_id BIGINT;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_subscriptions_startup') THEN
        ALTER TABLE subscriptions ADD CONSTRAINT fk_subscriptions_startup
            FOREIGN KEY (startup_id) REFERENCES startups(id) ON DELETE SET NULL;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_payments_startup') THEN
        ALTER TABLE payment_transactions ADD CONSTRAINT fk_payments_startup
            FOREIGN KEY (startup_id) REFERENCES startups(id) ON DELETE SET NULL;
    END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_subscriptions_startup ON subscriptions(startup_id);
CREATE INDEX IF NOT EXISTS idx_payments_startup ON payment_transactions(startup_id);

-- 6. Safely clear legacy auto-assigned 10-year STARTER placeholder rows (no payment & no startup)
UPDATE subscriptions s
SET status = 'CANCELLED',
    auto_renew = FALSE,
    updated_at = CURRENT_TIMESTAMP
WHERE s.status = 'ACTIVE'
  AND s.startup_id IS NULL
  AND s.end_date > (s.start_date + INTERVAL '5 years')
  AND EXISTS (SELECT 1 FROM subscription_plans sp WHERE sp.id = s.plan_id AND sp.code = 'STARTER')
  AND NOT EXISTS (SELECT 1 FROM payment_transactions pt WHERE pt.subscription_id = s.id)
  AND NOT EXISTS (SELECT 1 FROM startups st WHERE st.founder_id = s.user_id AND COALESCE(st.status, 'ACTIVE') <> 'DELETED');
