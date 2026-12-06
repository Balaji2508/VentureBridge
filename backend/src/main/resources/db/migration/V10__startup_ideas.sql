-- =========================================================================
-- Flyway Migration V10: Structured Startup Idea Submission & Approval Workflow
-- Preserves legacy startups, verification, appointments, and archival tables safely.
-- =========================================================================

CREATE TABLE IF NOT EXISTS startup_ideas (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    founder_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    startup_id BIGINT REFERENCES startups(id) ON DELETE SET NULL,

    -- Section A: Basic Information
    startup_name VARCHAR(200) NOT NULL,
    tagline VARCHAR(300),
    industry VARCHAR(120),
    category VARCHAR(120),
    startup_stage VARCHAR(80),
    location VARCHAR(150),
    website_url VARCHAR(500),

    -- Section B: Product or Startup Overview
    overview TEXT,
    idea_origin TEXT,
    problem_summary TEXT,
    motivation TEXT,
    unique_value_proposition TEXT,
    main_innovation TEXT,

    -- Section C: Problem and Solution
    problem_statement TEXT,
    market_challenges TEXT,
    proposed_solution TEXT,
    how_it_works TEXT,
    key_features TEXT,
    user_benefits TEXT,

    -- Section D: Target Market
    target_customers TEXT,
    target_audience TEXT,
    market_segment VARCHAR(200),
    geographic_market VARCHAR(200),
    market_opportunity TEXT,
    competitors TEXT,
    competitive_advantage TEXT,

    -- Section E: Business Model
    revenue_model VARCHAR(200),
    pricing_strategy TEXT,
    acquisition_strategy TEXT,
    growth_strategy TEXT,
    current_traction TEXT,

    -- Section F: Progress and Future Vision
    development_stage VARCHAR(120),
    achievements TEXT,
    existing_users TEXT,
    future_roadmap TEXT,
    expansion_plans TEXT,
    long_term_vision TEXT,

    -- Section G: Founder Information
    founder_name VARCHAR(150),
    founder_role VARCHAR(150),
    team_size INTEGER DEFAULT 1,
    team_background TEXT,
    relevant_experience TEXT,

    -- Section H: Investment Requirements (Optional, INR)
    investment_required BOOLEAN DEFAULT FALSE,
    investment_amount DECIMAL(15, 2),
    fund_utilization TEXT,
    preferred_investor_type VARCHAR(150),
    funding_stage VARCHAR(80),

    -- Submission & Admin Review State
    submission_status VARCHAR(40) NOT NULL DEFAULT 'DRAFT',
    admin_feedback TEXT,
    reviewed_by BIGINT REFERENCES users(id) ON DELETE SET NULL,
    reviewed_at TIMESTAMP,
    submitted_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_startup_ideas_founder ON startup_ideas(founder_id);
CREATE INDEX IF NOT EXISTS idx_startup_ideas_status ON startup_ideas(submission_status);
CREATE INDEX IF NOT EXISTS idx_startup_ideas_industry ON startup_ideas(industry);
CREATE INDEX IF NOT EXISTS idx_startup_ideas_stage ON startup_ideas(startup_stage);

CREATE TABLE IF NOT EXISTS startup_idea_interests (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    idea_id BIGINT NOT NULL REFERENCES startup_ideas(id) ON DELETE CASCADE,
    investor_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_idea_investor_interest UNIQUE (idea_id, investor_id)
);

CREATE INDEX IF NOT EXISTS idx_idea_interests_idea ON startup_idea_interests(idea_id);
CREATE INDEX IF NOT EXISTS idx_idea_interests_investor ON startup_idea_interests(investor_id);
