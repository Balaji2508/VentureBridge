-- =========================================================================
-- Flyway Migration V5: Pitch Requests & Subscription Pricing (PostgreSQL)
-- =========================================================================

-- 1. Create Pitch Requests Table
CREATE TABLE IF NOT EXISTS pitch_requests (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    investor_id BIGINT NOT NULL,
    startup_id BIGINT NOT NULL,
    founder_id BIGINT NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'PENDING',
    investment_range VARCHAR(100) NULL,
    notes TEXT NULL,
    preferred_date TIMESTAMP NULL,
    duration_minutes INT DEFAULT 30,
    meeting_type VARCHAR(100) DEFAULT 'Online Pitch (Google Meet)',
    meeting_link VARCHAR(500) NULL,
    response_notes TEXT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_pitch_investor FOREIGN KEY (investor_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_pitch_startup FOREIGN KEY (startup_id) REFERENCES startups(id) ON DELETE CASCADE,
    CONSTRAINT fk_pitch_founder FOREIGN KEY (founder_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_pitch_founder ON pitch_requests(founder_id);
CREATE INDEX IF NOT EXISTS idx_pitch_investor ON pitch_requests(investor_id);
CREATE INDEX IF NOT EXISTS idx_pitch_status ON pitch_requests(status);

-- 2. Final INR Subscription Plan Pricing
UPDATE subscription_plans
SET name = 'Starter Plan',
    price_monthly = 499.00,
    price_annual = 4990.00,
    max_startups = 1,
    max_appointments_per_month = 5,
    customer_discovery_enabled = TRUE,
    analytics_enabled = FALSE
WHERE code = 'STARTER';

UPDATE subscription_plans
SET name = 'Growth Plan',
    price_monthly = 999.00,
    price_annual = 9990.00,
    max_startups = 3,
    max_appointments_per_month = 20,
    customer_discovery_enabled = TRUE,
    analytics_enabled = TRUE
WHERE code = 'GROWTH';

UPDATE subscription_plans
SET name = 'Premium Plan',
    price_monthly = 1999.00,
    price_annual = 19990.00,
    max_startups = 10,
    max_appointments_per_month = 100,
    customer_discovery_enabled = TRUE,
    analytics_enabled = TRUE
WHERE code = 'PREMIUM';
