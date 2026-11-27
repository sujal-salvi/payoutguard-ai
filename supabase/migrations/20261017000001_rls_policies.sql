-- ====================================================================
-- PAYOUTGUARD AI - ROW LEVEL SECURITY (RLS) POLICIES
-- Migration: 20261017000001_rls_policies.sql
-- Description: Strict tenant isolation. Access is verified exclusively via
-- restaurant_members records mapped to auth.uid(), never by client-provided IDs.
-- ====================================================================

-- 1. Helper function: check if authenticated user belongs to the restaurant
CREATE OR REPLACE FUNCTION public.auth_is_restaurant_member(target_restaurant_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 
        FROM public.restaurant_members 
        WHERE restaurant_id = target_restaurant_id 
          AND user_id = auth.uid()
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- 2. Helper function: check if user has manager or owner role in restaurant
CREATE OR REPLACE FUNCTION public.auth_is_restaurant_manager(target_restaurant_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 
        FROM public.restaurant_members 
        WHERE restaurant_id = target_restaurant_id 
          AND user_id = auth.uid()
          AND role IN ('owner', 'manager')
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- ====================================================================
-- Enable RLS on all business entity tables
-- ====================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.restaurants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.restaurant_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.outlets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.commercial_terms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.uploaded_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.settlements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.settlement_lines ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.discrepancies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.discrepancy_evidence ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.disputes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dispute_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- --------------------------------------------------------------------
-- 1. Profiles Policies
-- --------------------------------------------------------------------
CREATE POLICY "Users can view their own profile"
    ON public.profiles FOR SELECT
    USING (id = auth.uid());

CREATE POLICY "Users can update their own profile"
    ON public.profiles FOR UPDATE
    USING (id = auth.uid());

-- --------------------------------------------------------------------
-- 2. Restaurants Policies
-- --------------------------------------------------------------------
CREATE POLICY "Members can view authorized restaurants"
    ON public.restaurants FOR SELECT
    USING (public.auth_is_restaurant_member(id) OR is_demo = TRUE);

CREATE POLICY "Owners/Managers can update restaurant settings"
    ON public.restaurants FOR UPDATE
    USING (public.auth_is_restaurant_manager(id));

-- --------------------------------------------------------------------
-- 3. Restaurant Members Policies
-- --------------------------------------------------------------------
CREATE POLICY "Members can view co-members in their workspace"
    ON public.restaurant_members FOR SELECT
    USING (public.auth_is_restaurant_member(restaurant_id));

CREATE POLICY "Owners can manage membership"
    ON public.restaurant_members FOR ALL
    USING (public.auth_is_restaurant_manager(restaurant_id));

-- --------------------------------------------------------------------
-- 4. Outlets Policies
-- --------------------------------------------------------------------
CREATE POLICY "Members can view workspace outlets"
    ON public.outlets FOR SELECT
    USING (public.auth_is_restaurant_member(restaurant_id));

CREATE POLICY "Managers can insert/update outlets"
    ON public.outlets FOR ALL
    USING (public.auth_is_restaurant_manager(restaurant_id));

-- --------------------------------------------------------------------
-- 5. Commercial Terms Policies
-- --------------------------------------------------------------------
CREATE POLICY "Members can view commercial terms"
    ON public.commercial_terms FOR SELECT
    USING (public.auth_is_restaurant_member(restaurant_id));

CREATE POLICY "Managers can insert/update commercial terms"
    ON public.commercial_terms FOR ALL
    USING (public.auth_is_restaurant_manager(restaurant_id));

-- --------------------------------------------------------------------
-- 6. Uploaded Files Policies
-- --------------------------------------------------------------------
CREATE POLICY "Members can view uploaded files in workspace"
    ON public.uploaded_files FOR SELECT
    USING (public.auth_is_restaurant_member(restaurant_id));

CREATE POLICY "Members can insert uploaded files"
    ON public.uploaded_files FOR INSERT
    WITH CHECK (public.auth_is_restaurant_member(restaurant_id));

-- --------------------------------------------------------------------
-- 7. Audit Runs Policies
-- --------------------------------------------------------------------
CREATE POLICY "Members can view audit runs"
    ON public.audit_runs FOR SELECT
    USING (public.auth_is_restaurant_member(restaurant_id));

CREATE POLICY "Members can run audits"
    ON public.audit_runs FOR ALL
    USING (public.auth_is_restaurant_member(restaurant_id));

-- --------------------------------------------------------------------
-- 8. Orders Policies
-- --------------------------------------------------------------------
CREATE POLICY "Members can view orders"
    ON public.orders FOR SELECT
    USING (public.auth_is_restaurant_member(restaurant_id));

CREATE POLICY "System/Members can manage orders"
    ON public.orders FOR ALL
    USING (public.auth_is_restaurant_member(restaurant_id));

-- --------------------------------------------------------------------
-- 9. Settlements & Settlement Lines Policies
-- --------------------------------------------------------------------
CREATE POLICY "Members can view settlements"
    ON public.settlements FOR SELECT
    USING (public.auth_is_restaurant_member(restaurant_id));

CREATE POLICY "Members can manage settlements"
    ON public.settlements FOR ALL
    USING (public.auth_is_restaurant_member(restaurant_id));

CREATE POLICY "Members can view settlement lines"
    ON public.settlement_lines FOR SELECT
    USING (public.auth_is_restaurant_member(restaurant_id));

CREATE POLICY "Members can manage settlement lines"
    ON public.settlement_lines FOR ALL
    USING (public.auth_is_restaurant_member(restaurant_id));

-- --------------------------------------------------------------------
-- 10. Discrepancies & Discrepancy Evidence Policies
-- --------------------------------------------------------------------
CREATE POLICY "Members can view discrepancies"
    ON public.discrepancies FOR SELECT
    USING (public.auth_is_restaurant_member(restaurant_id));

CREATE POLICY "Members can update discrepancy status"
    ON public.discrepancies FOR ALL
    USING (public.auth_is_restaurant_member(restaurant_id));

CREATE POLICY "Members can view discrepancy evidence"
    ON public.discrepancy_evidence FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.discrepancies d
            WHERE d.id = discrepancy_evidence.discrepancy_id
              AND public.auth_is_restaurant_member(d.restaurant_id)
        )
    );

-- --------------------------------------------------------------------
-- 11. Disputes & History Policies
-- --------------------------------------------------------------------
CREATE POLICY "Members can view disputes"
    ON public.disputes FOR SELECT
    USING (public.auth_is_restaurant_member(restaurant_id));

CREATE POLICY "Members can create and update disputes"
    ON public.disputes FOR ALL
    USING (public.auth_is_restaurant_member(restaurant_id));

CREATE POLICY "Members can view dispute status history"
    ON public.dispute_status_history FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.disputes disp
            WHERE disp.id = dispute_status_history.dispute_id
              AND public.auth_is_restaurant_member(disp.restaurant_id)
        )
    );

-- --------------------------------------------------------------------
-- 12. Audit Logs Policies (Append-only by members, read-only)
-- --------------------------------------------------------------------
CREATE POLICY "Members can view audit logs"
    ON public.audit_logs FOR SELECT
    USING (public.auth_is_restaurant_member(restaurant_id));

CREATE POLICY "Members can append audit logs"
    ON public.audit_logs FOR INSERT
    WITH CHECK (public.auth_is_restaurant_member(restaurant_id));

-- --------------------------------------------------------------------
-- 13. Notifications Policies
-- --------------------------------------------------------------------
CREATE POLICY "Users can view workspace notifications"
    ON public.notifications FOR SELECT
    USING (public.auth_is_restaurant_member(restaurant_id) AND (user_id = auth.uid() OR user_id IS NULL));

CREATE POLICY "Users can mark notifications as read"
    ON public.notifications FOR UPDATE
    USING (public.auth_is_restaurant_member(restaurant_id) AND (user_id = auth.uid() OR user_id IS NULL));
