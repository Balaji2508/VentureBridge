-- Seed Initial Data Migration V2
-- PostgreSQL-compatible: ON CONFLICT replaces ON DUPLICATE KEY UPDATE

-- Insert Roles
INSERT INTO roles (id, name) OVERRIDING SYSTEM VALUE VALUES
(1, 'ROLE_FOUNDER'),
(2, 'ROLE_INVESTOR'),
(3, 'ROLE_CUSTOMER'),
(4, 'ROLE_ADMIN')
ON CONFLICT (name) DO NOTHING;

-- Sync sequence after explicit ID inserts
SELECT setval(pg_get_serial_sequence('roles','id'), COALESCE((SELECT MAX(id) FROM roles), 0) + 1, false);

-- Insert Categories
INSERT INTO categories (id, name, slug, description, icon_name) OVERRIDING SYSTEM VALUE VALUES
(1, 'AI & DeepTech', 'ai-deeptech', 'Artificial intelligence, machine learning, robotics and proprietary algorithms.', 'Cpu'),
(2, 'FinTech', 'fintech', 'Next-generation banking, cross-border payments, blockchain and treasury software.', 'Wallet'),
(3, 'HealthTech', 'healthtech', 'Biotech, digital health devices, clinical informatics and telemedicine.', 'Activity'),
(4, 'CleanTech', 'cleantech', 'Renewable energy, solid-state batteries, carbon capture and ESG monitoring.', 'Zap'),
(5, 'Enterprise SaaS', 'enterprise-saas', 'Cloud infrastructure, zero-trust security, workflow automation and CRM.', 'Cloud'),
(6, 'AgriTech', 'agritech', 'Precision agriculture, drone analytics and automated irrigation.', 'Sprout')
ON CONFLICT (name) DO NOTHING;

SELECT setval(pg_get_serial_sequence('categories','id'), COALESCE((SELECT MAX(id) FROM categories), 0) + 1, false);

-- Insert Subscription Plans (USD base, overwritten to INR in V3)
INSERT INTO subscription_plans (id, name, code, price_monthly, price_annual, max_startups, max_appointments_per_month, customer_discovery_enabled, analytics_enabled, is_active) OVERRIDING SYSTEM VALUE VALUES
(1, 'Starter', 'STARTER', 0.00, 0.00, 1, 5, FALSE, FALSE, TRUE),
(2, 'Growth', 'GROWTH', 49.00, 39.00, 3, 25, TRUE, TRUE, TRUE),
(3, 'Premium', 'PREMIUM', 129.00, 99.00, 10, 100, TRUE, TRUE, TRUE)
ON CONFLICT (code) DO NOTHING;

SELECT setval(pg_get_serial_sequence('subscription_plans','id'), COALESCE((SELECT MAX(id) FROM subscription_plans), 0) + 1, false);
