-- ====================================================================
-- PAYOUTGUARD AI - DATABASE SCHEMA
-- Migration: 20261017000000_init_schema.sql
-- Description: Core relational schema with multi-tenant workspace isolation,
-- foreign keys, check constraints, financial precision, and auditability.
-- ====================================================================

-- 1. Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 2. Profiles Table (Linked to Supabase auth.users)
CREATE TABLE IF NOT EXISTS profiles (
    id UUID PRIMARY KEY,
    email VARCHAR(255) NOT NULL UNIQUE,
    full_name VARCHAR(255),
    role VARCHAR(50) DEFAULT 'owner' CHECK (role IN ('owner', 'manager', 'auditor', 'viewer')),
    avatar_url TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Restaurants Table (Tenants)
CREATE TABLE IF NOT EXISTS restaurants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    legal_entity VARCHAR(255),
    currency VARCHAR(8) DEFAULT 'INR',
    is_demo BOOLEAN DEFAULT FALSE,
    settings JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Restaurant Members (Multi-user tenant isolation)
CREATE TABLE IF NOT EXISTS restaurant_members (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    restaurant_id UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    role VARCHAR(50) DEFAULT 'owner' CHECK (role IN ('owner', 'manager', 'auditor', 'viewer')),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT uq_restaurant_member UNIQUE (restaurant_id, user_id)
);

-- 5. Outlets Table (Multi-Outlet Workspaces)
CREATE TABLE IF NOT EXISTS outlets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    restaurant_id UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    code VARCHAR(64),
    platform_outlet_ids JSONB DEFAULT '{}'::jsonb, -- e.g. {"zomato": "ZOM-BLR-01", "swiggy": "SWG-BLR-01"}
    address TEXT,
    city VARCHAR(100),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. Commercial Terms (Versioned contractual terms)
CREATE TABLE IF NOT EXISTS commercial_terms (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    restaurant_id UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    outlet_id UUID REFERENCES outlets(id) ON DELETE SET NULL,
    platform VARCHAR(32) NOT NULL DEFAULT 'all' CHECK (platform IN ('zomato', 'swiggy', 'all')),
    name VARCHAR(255) NOT NULL,
    version INT NOT NULL DEFAULT 1,
    effective_from DATE NOT NULL,
    effective_to DATE,
    commission_rate NUMERIC(6,4) NOT NULL DEFAULT 0.2000, -- e.g. 0.2000 = 20%
    commission_basis VARCHAR(64) NOT NULL DEFAULT 'gross_order_value' CHECK (commission_basis IN ('gross_order_value', 'net_merchandise_value')),
    fixed_fee_per_order NUMERIC(10,2) NOT NULL DEFAULT 0.00,
    payment_gateway_fee_rate NUMERIC(6,4) NOT NULL DEFAULT 0.0200, -- 2%
    gst_rate NUMERIC(6,4) NOT NULL DEFAULT 0.1800, -- 18% on platform commission & fees
    discount_funding_platform_share NUMERIC(6,4) NOT NULL DEFAULT 0.0000, -- 0% platform
    discount_funding_restaurant_share NUMERIC(6,4) NOT NULL DEFAULT 1.0000, -- 100% restaurant
    cancellation_refund_restaurant_burden NUMERIC(6,4) NOT NULL DEFAULT 1.0000,
    terms_metadata JSONB DEFAULT '{}'::jsonb,
    is_active BOOLEAN DEFAULT TRUE,
    created_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. Uploaded Files Table (Private storage references)
CREATE TABLE IF NOT EXISTS uploaded_files (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    restaurant_id UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    outlet_id UUID REFERENCES outlets(id) ON DELETE SET NULL,
    file_type VARCHAR(64) NOT NULL CHECK (file_type IN ('order_report', 'settlement_report', 'commercial_contract')),
    original_filename VARCHAR(255) NOT NULL,
    storage_path VARCHAR(512) NOT NULL,
    file_size_bytes BIGINT NOT NULL,
    row_count INT DEFAULT 0,
    mime_type VARCHAR(128) NOT NULL,
    status VARCHAR(32) DEFAULT 'uploaded' CHECK (status IN ('uploaded', 'validating', 'validated', 'failed', 'archived')),
    validation_summary JSONB DEFAULT '{}'::jsonb,
    uploaded_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 8. Audit Runs Table
CREATE TABLE IF NOT EXISTS audit_runs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    restaurant_id UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    outlet_id UUID REFERENCES outlets(id) ON DELETE SET NULL,
    run_number INT NOT NULL,
    name VARCHAR(255) NOT NULL,
    status VARCHAR(32) DEFAULT 'pending' CHECK (status IN ('pending', 'running', 'completed', 'failed')),
    commercial_terms_id UUID REFERENCES commercial_terms(id) ON DELETE SET NULL,
    order_file_id UUID REFERENCES uploaded_files(id) ON DELETE SET NULL,
    settlement_file_id UUID REFERENCES uploaded_files(id) ON DELETE SET NULL,
    total_orders_audited INT DEFAULT 0,
    total_settlements_processed INT DEFAULT 0,
    total_gross_order_amount NUMERIC(14,2) DEFAULT 0.00,
    total_expected_payout NUMERIC(14,2) DEFAULT 0.00,
    total_actual_payout NUMERIC(14,2) DEFAULT 0.00,
    total_discrepancy_amount NUMERIC(14,2) DEFAULT 0.00,
    total_reconciled_orders INT DEFAULT 0,
    total_discrepant_orders INT DEFAULT 0,
    total_missing_settlement_orders INT DEFAULT 0,
    total_delayed_settlement_orders INT DEFAULT 0,
    tolerance_amount NUMERIC(8,2) DEFAULT 1.00,
    run_metadata JSONB DEFAULT '{}'::jsonb,
    created_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    completed_at TIMESTAMPTZ
);

-- 9. Orders Table
CREATE TABLE IF NOT EXISTS orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    restaurant_id UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    outlet_id UUID NOT NULL REFERENCES outlets(id) ON DELETE CASCADE,
    audit_run_id UUID REFERENCES audit_runs(id) ON DELETE SET NULL,
    platform VARCHAR(32) NOT NULL CHECK (platform IN ('zomato', 'swiggy')),
    platform_order_id VARCHAR(128) NOT NULL,
    order_date TIMESTAMPTZ NOT NULL,
    order_status VARCHAR(32) DEFAULT 'delivered' CHECK (order_status IN ('delivered', 'cancelled', 'refunded', 'returned')),
    customer_payable NUMERIC(12,2) DEFAULT 0.00,
    gross_amount NUMERIC(12,2) NOT NULL,
    restaurant_discount NUMERIC(12,2) DEFAULT 0.00,
    platform_discount NUMERIC(12,2) DEFAULT 0.00,
    packaging_charge NUMERIC(12,2) DEFAULT 0.00,
    delivery_charge NUMERIC(12,2) DEFAULT 0.00,
    taxes NUMERIC(12,2) DEFAULT 0.00,
    expected_commission NUMERIC(12,2) DEFAULT 0.00,
    expected_tax_on_commission NUMERIC(12,2) DEFAULT 0.00,
    expected_fixed_fees NUMERIC(12,2) DEFAULT 0.00,
    expected_payout NUMERIC(12,2) NOT NULL,
    raw_data JSONB DEFAULT '{}'::jsonb,
    source_file_id UUID REFERENCES uploaded_files(id) ON DELETE SET NULL,
    source_row_number INT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT uq_restaurant_platform_order UNIQUE (restaurant_id, platform, platform_order_id)
);

-- 10. Settlements Table
CREATE TABLE IF NOT EXISTS settlements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    restaurant_id UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    outlet_id UUID REFERENCES outlets(id) ON DELETE SET NULL,
    audit_run_id UUID REFERENCES audit_runs(id) ON DELETE SET NULL,
    platform VARCHAR(32) NOT NULL CHECK (platform IN ('zomato', 'swiggy')),
    settlement_reference VARCHAR(128) NOT NULL,
    settlement_date DATE NOT NULL,
    period_start DATE,
    period_end DATE,
    gross_settlement_amount NUMERIC(14,2) DEFAULT 0.00,
    net_payout_amount NUMERIC(14,2) NOT NULL,
    deductions_amount NUMERIC(14,2) DEFAULT 0.00,
    currency VARCHAR(8) DEFAULT 'INR',
    raw_data JSONB DEFAULT '{}'::jsonb,
    source_file_id UUID REFERENCES uploaded_files(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 11. Settlement Lines Table
CREATE TABLE IF NOT EXISTS settlement_lines (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    settlement_id UUID NOT NULL REFERENCES settlements(id) ON DELETE CASCADE,
    restaurant_id UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    outlet_id UUID REFERENCES outlets(id) ON DELETE SET NULL,
    platform_order_id VARCHAR(128),
    line_type VARCHAR(64) DEFAULT 'order_payout' CHECK (line_type IN (
        'order_payout', 'refund_adjustment', 'fee_deduction', 'tax_deduction',
        'cancellation_recovery', 'cross_period_credit', 'delivery_charge_reversal', 'other'
    )),
    order_date TIMESTAMPTZ,
    gross_amount NUMERIC(12,2) DEFAULT 0.00,
    commission_deducted NUMERIC(12,2) DEFAULT 0.00,
    gst_deducted NUMERIC(12,2) DEFAULT 0.00,
    pg_fee_deducted NUMERIC(12,2) DEFAULT 0.00,
    customer_discount NUMERIC(12,2) DEFAULT 0.00,
    refunds_deducted NUMERIC(12,2) DEFAULT 0.00,
    other_deductions NUMERIC(12,2) DEFAULT 0.00,
    net_allocated_payout NUMERIC(12,2) NOT NULL,
    raw_data JSONB DEFAULT '{}'::jsonb,
    source_file_id UUID REFERENCES uploaded_files(id) ON DELETE SET NULL,
    source_row_number INT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 12. Discrepancies Table
CREATE TABLE IF NOT EXISTS discrepancies (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    restaurant_id UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    outlet_id UUID NOT NULL REFERENCES outlets(id) ON DELETE CASCADE,
    audit_run_id UUID REFERENCES audit_runs(id) ON DELETE CASCADE,
    order_id UUID REFERENCES orders(id) ON DELETE SET NULL,
    settlement_line_id UUID REFERENCES settlement_lines(id) ON DELETE SET NULL,
    platform_order_id VARCHAR(128) NOT NULL,
    platform VARCHAR(32) NOT NULL DEFAULT 'zomato',
    classification VARCHAR(64) NOT NULL CHECK (classification IN (
        'reconciled',
        'verified_mismatch',
        'potential_discrepancy',
        'insufficient_evidence',
        'pending_settlement'
    )),
    category VARCHAR(64) NOT NULL CHECK (category IN (
        'reconciled_exact',
        'commission_overcharge',
        'unauthorized_deduction',
        'missing_settlement',
        'duplicate_deduction',
        'incorrect_discount_funding',
        'delayed_settlement',
        'tax_mismatch',
        'unmatched_adjustment',
        'cross_period_resolved'
    )),
    gross_amount NUMERIC(12,2) NOT NULL,
    expected_payout NUMERIC(12,2) NOT NULL,
    actual_payout NUMERIC(12,2) NOT NULL,
    difference_amount NUMERIC(12,2) NOT NULL,
    priority_score NUMERIC(5,2) DEFAULT 0.00, -- 0 to 100 ranking score
    priority_level VARCHAR(32) DEFAULT 'medium' CHECK (priority_level IN ('low', 'medium', 'high', 'critical')),
    priority_reasons TEXT[] DEFAULT '{}',
    dispute_deadline DATE,
    is_resolved BOOLEAN DEFAULT FALSE,
    resolution_notes TEXT,
    money_trail_steps JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 13. Discrepancy Evidence Table
CREATE TABLE IF NOT EXISTS discrepancy_evidence (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    discrepancy_id UUID NOT NULL REFERENCES discrepancies(id) ON DELETE CASCADE,
    evidence_type VARCHAR(64) NOT NULL CHECK (evidence_type IN (
        'order_row',
        'settlement_row',
        'commercial_term_clause',
        'cross_period_settlement',
        'calculated_proof',
        'tax_invoice_reference'
    )),
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    source_reference VARCHAR(255) NOT NULL,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 14. Disputes Table
CREATE TABLE IF NOT EXISTS disputes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    restaurant_id UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    outlet_id UUID NOT NULL REFERENCES outlets(id) ON DELETE CASCADE,
    discrepancy_id UUID REFERENCES discrepancies(id) ON DELETE SET NULL,
    dispute_reference VARCHAR(64) NOT NULL UNIQUE,
    platform VARCHAR(32) NOT NULL,
    category VARCHAR(64) NOT NULL,
    amount_under_dispute NUMERIC(12,2) NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'draft' CHECK (status IN (
        'draft',
        'ready_for_submission',
        'submitted',
        'under_review',
        'accepted',
        'rejected',
        'resolved',
        'closed'
    )),
    claim_title VARCHAR(255) NOT NULL,
    claim_body TEXT NOT NULL,
    supporting_evidence_summary TEXT,
    suggested_resolution TEXT,
    submission_channel VARCHAR(64) DEFAULT 'manual_portal',
    external_ticket_id VARCHAR(128),
    dispute_metadata JSONB DEFAULT '{}'::jsonb,
    created_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 15. Dispute Status History (Auditability)
CREATE TABLE IF NOT EXISTS dispute_status_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    dispute_id UUID NOT NULL REFERENCES disputes(id) ON DELETE CASCADE,
    previous_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    change_notes TEXT,
    changed_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 16. Audit Trail Logs (Immutable audit history)
CREATE TABLE IF NOT EXISTS audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    restaurant_id UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    user_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
    action VARCHAR(64) NOT NULL,
    entity_type VARCHAR(64) NOT NULL,
    entity_id UUID,
    details JSONB DEFAULT '{}'::jsonb,
    ip_address VARCHAR(64),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 17. In-App Notifications
CREATE TABLE IF NOT EXISTS notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    restaurant_id UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    severity VARCHAR(32) DEFAULT 'info' CHECK (severity IN ('info', 'warning', 'urgent')),
    link_url VARCHAR(255),
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for high-throughput reconciliation queries and multi-tenant performance
CREATE INDEX IF NOT EXISTS idx_members_user ON restaurant_members(user_id);
CREATE INDEX IF NOT EXISTS idx_members_restaurant ON restaurant_members(restaurant_id);
CREATE INDEX IF NOT EXISTS idx_outlets_restaurant ON outlets(restaurant_id);
CREATE INDEX IF NOT EXISTS idx_orders_restaurant ON orders(restaurant_id);
CREATE INDEX IF NOT EXISTS idx_orders_platform_id ON orders(platform_order_id);
CREATE INDEX IF NOT EXISTS idx_orders_date ON orders(order_date);
CREATE INDEX IF NOT EXISTS idx_settlements_restaurant ON settlements(restaurant_id);
CREATE INDEX IF NOT EXISTS idx_settlement_lines_order_id ON settlement_lines(platform_order_id);
CREATE INDEX IF NOT EXISTS idx_discrepancies_restaurant ON discrepancies(restaurant_id);
CREATE INDEX IF NOT EXISTS idx_discrepancies_outlet ON discrepancies(outlet_id);
CREATE INDEX IF NOT EXISTS idx_discrepancies_audit_run ON discrepancies(audit_run_id);
CREATE INDEX IF NOT EXISTS idx_discrepancies_platform_order ON discrepancies(platform_order_id);
CREATE INDEX IF NOT EXISTS idx_discrepancies_classification ON discrepancies(classification);
CREATE INDEX IF NOT EXISTS idx_discrepancies_priority ON discrepancies(priority_level, priority_score DESC);
CREATE INDEX IF NOT EXISTS idx_disputes_restaurant ON disputes(restaurant_id);
CREATE INDEX IF NOT EXISTS idx_disputes_status ON disputes(status);
CREATE INDEX IF NOT EXISTS idx_audit_logs_restaurant ON audit_logs(restaurant_id);
