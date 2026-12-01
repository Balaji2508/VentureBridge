-- =========================================================================
-- Flyway Migration V3: India-First Platform Requirements (PostgreSQL)
-- Adds Indian geographical details, GSTIN, INR pricing, Razorpay metadata.
-- =========================================================================

-- 1. Extend Users table with India-specific fields
ALTER TABLE users
    ADD COLUMN IF NOT EXISTS state VARCHAR(100) NULL,
    ADD COLUMN IF NOT EXISTS city VARCHAR(100) NULL,
    ADD COLUMN IF NOT EXISTS pincode VARCHAR(10) NULL,
    ADD COLUMN IF NOT EXISTS district VARCHAR(100) NULL,
    ADD COLUMN IF NOT EXISTS business_address TEXT NULL,
    ADD COLUMN IF NOT EXISTS gstin VARCHAR(20) NULL;

-- 2. Extend Founder Profiles
ALTER TABLE founder_profiles
    ADD COLUMN IF NOT EXISTS state VARCHAR(100) NULL,
    ADD COLUMN IF NOT EXISTS city VARCHAR(100) NULL,
    ADD COLUMN IF NOT EXISTS pincode VARCHAR(10) NULL,
    ADD COLUMN IF NOT EXISTS gstin VARCHAR(20) NULL;

-- 3. Extend Investor Profiles
ALTER TABLE investor_profiles
    ADD COLUMN IF NOT EXISTS state VARCHAR(100) NULL,
    ADD COLUMN IF NOT EXISTS city VARCHAR(100) NULL,
    ADD COLUMN IF NOT EXISTS pincode VARCHAR(10) NULL,
    ADD COLUMN IF NOT EXISTS gstin VARCHAR(20) NULL;

-- 4. Extend Customer Profiles
ALTER TABLE customer_profiles
    ADD COLUMN IF NOT EXISTS state VARCHAR(100) NULL,
    ADD COLUMN IF NOT EXISTS city VARCHAR(100) NULL,
    ADD COLUMN IF NOT EXISTS pincode VARCHAR(10) NULL,
    ADD COLUMN IF NOT EXISTS gstin VARCHAR(20) NULL;

-- 5. Extend Startups with Indian Hub Locations
ALTER TABLE startups
    ADD COLUMN IF NOT EXISTS state VARCHAR(100) NULL,
    ADD COLUMN IF NOT EXISTS city VARCHAR(100) NULL,
    ADD COLUMN IF NOT EXISTS pincode VARCHAR(10) NULL;

-- 6. Extend Payment Transactions for Razorpay
ALTER TABLE payment_transactions
    ADD COLUMN IF NOT EXISTS razorpay_order_id VARCHAR(100) NULL,
    ADD COLUMN IF NOT EXISTS razorpay_payment_id VARCHAR(100) NULL,
    ADD COLUMN IF NOT EXISTS razorpay_signature VARCHAR(255) NULL,
    ADD COLUMN IF NOT EXISTS base_amount DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
    ADD COLUMN IF NOT EXISTS tax_amount DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
    ADD COLUMN IF NOT EXISTS invoice_number VARCHAR(50) NULL,
    ADD COLUMN IF NOT EXISTS gstin VARCHAR(20) NULL;

-- Update currency default to INR
ALTER TABLE payment_transactions ALTER COLUMN currency SET DEFAULT 'INR';

-- 7. Update Subscription Plans to Indian Rupee (INR) Pricing
UPDATE subscription_plans
SET price_monthly = 0.00,
    price_annual = 0.00
WHERE code = 'STARTER';

UPDATE subscription_plans
SET name = 'Growth',
    code = 'GROWTH',
    price_monthly = 2999.00,
    price_annual = 29990.00
WHERE code = 'GROWTH';

UPDATE subscription_plans
SET name = 'Premium',
    code = 'PREMIUM',
    price_monthly = 8999.00,
    price_annual = 89990.00
WHERE code = 'PREMIUM';
