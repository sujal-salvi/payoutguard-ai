-- ====================================================================
-- PAYOUTGUARD AI - SYNTHETIC DEMO SEED DATA
-- File: supabase/seed.sql
-- Description: Reproducible multi-outlet demo workspace with planted
-- edge cases, verified mismatches, false alarms, and cross-settlement cases.
-- ====================================================================

-- Demo User Profile
INSERT INTO public.profiles (id, email, full_name, role)
VALUES 
    ('00000000-0000-0000-0000-000000000001', 'demo@payoutguard.ai', 'Sujal (Demo Auditor)', 'owner'),
    ('00000000-0000-0000-0000-000000000002', 'manager@payoutguard.ai', 'Vikram Patel', 'manager')
ON CONFLICT (id) DO UPDATE SET full_name = EXCLUDED.full_name;

-- Demo Restaurant Workspace
INSERT INTO public.restaurants (id, name, legal_entity, currency, is_demo, settings)
VALUES (
    '11111111-1111-1111-1111-111111111111',
    'Biryani & Bowls Co. (Demo Workspace)',
    'B&B Hospitality Private Limited',
    'INR',
    TRUE,
    '{"auto_audit": true, "default_tolerance": 1.00, "supported_platforms": ["zomato", "swiggy"]}'::jsonb
)
ON CONFLICT (id) DO NOTHING;

-- Associate Demo User with Workspace
INSERT INTO public.restaurant_members (id, restaurant_id, user_id, role)
VALUES 
    ('22222222-2222-2222-2222-222222222201', '11111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-000000000001', 'owner'),
    ('22222222-2222-2222-2222-222222222202', '11111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-000000000002', 'manager')
ON CONFLICT (id) DO NOTHING;

-- Multi-Outlet Setup
INSERT INTO public.outlets (id, restaurant_id, name, code, platform_outlet_ids, address, city, is_active)
VALUES 
    (
        '33333333-3333-3333-3333-333333333301',
        '11111111-1111-1111-1111-111111111111',
        'Indiranagar Flagship',
        'BLR-IND-01',
        '{"zomato": "ZOM-BLR-01", "swiggy": "SWG-BLR-01"}'::jsonb,
        '100 Feet Road, Indiranagar',
        'Bengaluru',
        TRUE
    ),
    (
        '33333333-3333-3333-3333-333333333302',
        '11111111-1111-1111-1111-111111111111',
        'Koramangala Cloud Kitchen',
        'BLR-KOR-02',
        '{"zomato": "ZOM-BLR-02", "swiggy": "SWG-BLR-02"}'::jsonb,
        '5th Block, Koramangala',
        'Bengaluru',
        TRUE
    )
ON CONFLICT (id) DO NOTHING;

-- Commercial Terms (Versioned)
INSERT INTO public.commercial_terms (
    id, restaurant_id, outlet_id, platform, name, version, effective_from, effective_to,
    commission_rate, commission_basis, fixed_fee_per_order, payment_gateway_fee_rate, gst_rate,
    discount_funding_platform_share, discount_funding_restaurant_share, terms_metadata, is_active
) VALUES 
    (
        '44444444-4444-4444-4444-444444444401',
        '11111111-1111-1111-1111-111111111111',
        NULL,
        'zomato',
        'Zomato Standard Master Agreement 2026',
        1,
        '2026-01-01',
        NULL,
        0.2000, -- 20%
        'gross_order_value',
        0.00,
        0.0200, -- 2% PG fee
        0.1800, -- 18% GST on service charges
        0.0000,
        1.0000,
        '{"cancellation_clause": "50% compensation for food prepared", "contract_ref": "ZOM-AGR-2026-991"}'::jsonb,
        TRUE
    ),
    (
        '44444444-4444-4444-4444-444444444402',
        '11111111-1111-1111-1111-111111111111',
        NULL,
        'swiggy',
        'Swiggy Growth Partner Terms 2026',
        1,
        '2026-01-01',
        NULL,
        0.2200, -- 22%
        'gross_order_value',
        5.00, -- Rs 5 fixed tech fee
        0.0200,
        0.1800,
        0.0000,
        1.0000,
        '{"contract_ref": "SWG-AGR-2026-412"}'::jsonb,
        TRUE
    )
ON CONFLICT (id) DO NOTHING;
