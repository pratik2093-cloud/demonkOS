-- ============================================================================
-- deMONK Studio OS — Security Hardening RLS Migration
-- Replaces overly permissive USING (true) and anon policies with least-privilege
-- role- and ownership-based policies.
--
-- IMPORTANT: After applying this migration, public client portal routes
-- (/share/[token], /share/contract/[token], /api/share/*, /api/client-reviews,
-- contract signing PATCH) MUST read/write via server-side createAdminClient()
-- strictly AFTER verifying the share/signing token server-side.
-- ============================================================================

-- 1. Role & identity helpers (SECURITY DEFINER to avoid recursive RLS lookups)
CREATE OR REPLACE FUNCTION public.current_app_user_id()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT id FROM public.users WHERE supabase_id = auth.uid()::text LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.current_app_user_role()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.users WHERE supabase_id = auth.uid()::text LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.is_director()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(public.current_app_user_role() = 'DIRECTOR', FALSE);
$$;

CREATE OR REPLACE FUNCTION public.is_director_or_pm()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(public.current_app_user_role() IN ('DIRECTOR', 'PM'), FALSE);
$$;

-- Restrict helper execution to authenticated users only
REVOKE ALL ON FUNCTION public.current_app_user_id() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.current_app_user_role() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_director() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_director_or_pm() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.current_app_user_id() TO authenticated;
GRANT EXECUTE ON FUNCTION public.current_app_user_role() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_director() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_director_or_pm() TO authenticated;

-- 2. Drop all legacy permissive policies
DO $$
DECLARE
  pol RECORD;
BEGIN
  FOR pol IN
    SELECT tablename, policyname
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename IN (
        'users', 'global_rates', 'rate_cards', 'clients', 'projects',
        'project_stages', 'tasks', 'subtasks', 'microtasks', 'timelogs',
        'invoices', 'briefs', 'checklist_items', 'expenses', 'assets',
        'client_share_tokens', 'notifications', 'attendance', 'leave_requests',
        'retainer_months', 'client_reviews', 'purchase_orders', 'contracts',
        'contract_signatures', 'audit_logs', 'deals'
      )
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', pol.policyname, pol.tablename);
  END LOOP;
END $$;

-- 3. Ensure RLS is enabled on all application tables
ALTER TABLE IF EXISTS public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.global_rates ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.rate_cards ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.project_stages ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.subtasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.microtasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.timelogs ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.briefs ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.checklist_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.client_share_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.leave_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.retainer_months ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.client_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.purchase_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.contracts ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.contract_signatures ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.deals ENABLE ROW LEVEL SECURITY;

-- 4. Users (prevent self role-escalation!)
CREATE POLICY users_select_auth ON public.users
  FOR SELECT TO authenticated USING (true);
CREATE POLICY users_insert_director ON public.users
  FOR INSERT TO authenticated WITH CHECK (public.is_director());
CREATE POLICY users_delete_director ON public.users
  FOR DELETE TO authenticated USING (public.is_director());
CREATE POLICY users_update_director ON public.users
  FOR UPDATE TO authenticated
  USING (public.is_director())
  WITH CHECK (public.is_director());
CREATE POLICY users_update_self_no_role_change ON public.users
  FOR UPDATE TO authenticated
  USING (supabase_id = auth.uid()::text)
  WITH CHECK (
    supabase_id = auth.uid()::text
    AND role = public.current_app_user_role()
  );

-- 5. Rate cards & global rates (readable by studio, editable by DIRECTOR only)
CREATE POLICY global_rates_select ON public.global_rates
  FOR SELECT TO authenticated USING (true);
CREATE POLICY global_rates_write_director ON public.global_rates
  FOR ALL TO authenticated USING (public.is_director()) WITH CHECK (public.is_director());

CREATE POLICY rate_cards_select ON public.rate_cards
  FOR SELECT TO authenticated USING (true);
CREATE POLICY rate_cards_write_director ON public.rate_cards
  FOR ALL TO authenticated USING (public.is_director()) WITH CHECK (public.is_director());

-- 6. Clients & Deals (DIRECTOR/PM write, authenticated read clients; deals DIRECTOR/PM only)
CREATE POLICY clients_select ON public.clients
  FOR SELECT TO authenticated USING (true);
CREATE POLICY clients_insert_pm ON public.clients
  FOR INSERT TO authenticated WITH CHECK (public.is_director_or_pm());
CREATE POLICY clients_update_pm ON public.clients
  FOR UPDATE TO authenticated USING (public.is_director_or_pm()) WITH CHECK (public.is_director_or_pm());
CREATE POLICY clients_delete_director ON public.clients
  FOR DELETE TO authenticated USING (public.is_director());

DO $$
BEGIN
  IF to_regclass('public.deals') IS NOT NULL THEN
    CREATE POLICY deals_pm_all ON public.deals
      FOR ALL TO authenticated USING (public.is_director_or_pm()) WITH CHECK (public.is_director_or_pm());
  END IF;
END $$;

-- 7. Projects & Stages (readable by studio; write restricted to DIRECTOR/PM)
CREATE POLICY projects_select ON public.projects
  FOR SELECT TO authenticated USING (true);
CREATE POLICY projects_insert_pm ON public.projects
  FOR INSERT TO authenticated WITH CHECK (public.is_director_or_pm());
CREATE POLICY projects_update_pm ON public.projects
  FOR UPDATE TO authenticated USING (public.is_director_or_pm()) WITH CHECK (public.is_director_or_pm());
CREATE POLICY projects_delete_director ON public.projects
  FOR DELETE TO authenticated USING (public.is_director());

CREATE POLICY stages_select ON public.project_stages
  FOR SELECT TO authenticated USING (true);
CREATE POLICY stages_write_pm ON public.project_stages
  FOR ALL TO authenticated USING (public.is_director_or_pm()) WITH CHECK (public.is_director_or_pm());

-- 8. Delivery / execution tables (collaborative within authenticated studio team)
CREATE POLICY tasks_auth ON public.tasks
  FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY subtasks_auth ON public.subtasks
  FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY microtasks_auth ON public.microtasks
  FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY checklist_auth ON public.checklist_items
  FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY assets_auth ON public.assets
  FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY briefs_auth ON public.briefs
  FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY retainer_months_select ON public.retainer_months
  FOR SELECT TO authenticated USING (true);
CREATE POLICY retainer_months_write_pm ON public.retainer_months
  FOR ALL TO authenticated USING (public.is_director_or_pm()) WITH CHECK (public.is_director_or_pm());

-- 9. Financial & Legal tables (strictly DIRECTOR / PM)
CREATE POLICY invoices_pm_all ON public.invoices
  FOR ALL TO authenticated USING (public.is_director_or_pm()) WITH CHECK (public.is_director_or_pm());
CREATE POLICY expenses_pm_all ON public.expenses
  FOR ALL TO authenticated USING (public.is_director_or_pm()) WITH CHECK (public.is_director_or_pm());
CREATE POLICY po_pm_all ON public.purchase_orders
  FOR ALL TO authenticated USING (public.is_director_or_pm()) WITH CHECK (public.is_director_or_pm());
CREATE POLICY contracts_pm_all ON public.contracts
  FOR ALL TO authenticated USING (public.is_director_or_pm()) WITH CHECK (public.is_director_or_pm());
CREATE POLICY signatures_pm_select ON public.contract_signatures
  FOR SELECT TO authenticated USING (public.is_director_or_pm());
CREATE POLICY signatures_pm_insert ON public.contract_signatures
  FOR INSERT TO authenticated WITH CHECK (public.is_director_or_pm());
CREATE POLICY share_tokens_pm_all ON public.client_share_tokens
  FOR ALL TO authenticated USING (public.is_director_or_pm()) WITH CHECK (public.is_director_or_pm());

-- 10. Client Reviews (authenticated studio access; anon mediated server-side only)
CREATE POLICY reviews_select_auth ON public.client_reviews
  FOR SELECT TO authenticated USING (true);
CREATE POLICY reviews_write_auth ON public.client_reviews
  FOR ALL TO authenticated USING (public.is_director_or_pm()) WITH CHECK (public.is_director_or_pm());

-- 11. Personal / HR tables (self or DIRECTOR/PM)
CREATE POLICY timelogs_select ON public.timelogs
  FOR SELECT TO authenticated
  USING (user_id = public.current_app_user_id() OR public.is_director_or_pm());
CREATE POLICY timelogs_insert_self ON public.timelogs
  FOR INSERT TO authenticated
  WITH CHECK (user_id = public.current_app_user_id() OR public.is_director_or_pm());
CREATE POLICY timelogs_update_self ON public.timelogs
  FOR UPDATE TO authenticated
  USING (user_id = public.current_app_user_id() OR public.is_director_or_pm())
  WITH CHECK (user_id = public.current_app_user_id() OR public.is_director_or_pm());
CREATE POLICY timelogs_delete_self ON public.timelogs
  FOR DELETE TO authenticated
  USING (user_id = public.current_app_user_id() OR public.is_director_or_pm());

CREATE POLICY attendance_select ON public.attendance
  FOR SELECT TO authenticated
  USING (user_id = public.current_app_user_id() OR user_id = auth.uid()::text OR public.is_director_or_pm());
CREATE POLICY attendance_insert_self ON public.attendance
  FOR INSERT TO authenticated
  WITH CHECK (user_id = public.current_app_user_id() OR user_id = auth.uid()::text OR public.is_director_or_pm());
CREATE POLICY attendance_update_self ON public.attendance
  FOR UPDATE TO authenticated
  USING (user_id = public.current_app_user_id() OR user_id = auth.uid()::text OR public.is_director_or_pm())
  WITH CHECK (user_id = public.current_app_user_id() OR user_id = auth.uid()::text OR public.is_director_or_pm());

CREATE POLICY leave_select ON public.leave_requests
  FOR SELECT TO authenticated
  USING (user_id = public.current_app_user_id() OR user_id = auth.uid()::text OR public.is_director_or_pm());
CREATE POLICY leave_insert_self ON public.leave_requests
  FOR INSERT TO authenticated
  WITH CHECK (
    (user_id = public.current_app_user_id() OR user_id = auth.uid()::text)
    AND status = 'PENDING'
  );
CREATE POLICY leave_update_pm ON public.leave_requests
  FOR UPDATE TO authenticated
  USING (public.is_director_or_pm())
  WITH CHECK (public.is_director_or_pm());

-- 12. Notifications (self or broadcast 'all')
CREATE POLICY notifications_select ON public.notifications
  FOR SELECT TO authenticated
  USING (user_id = auth.uid()::text OR user_id = public.current_app_user_id() OR user_id = 'all');
CREATE POLICY notifications_update ON public.notifications
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid()::text OR user_id = public.current_app_user_id() OR user_id = 'all')
  WITH CHECK (user_id = auth.uid()::text OR user_id = public.current_app_user_id() OR user_id = 'all');
CREATE POLICY notifications_insert_pm ON public.notifications
  FOR INSERT TO authenticated WITH CHECK (public.is_director_or_pm());

-- 13. Audit Logs (append-only for authenticated actor, readable by DIRECTOR/PM only)
CREATE POLICY audit_logs_select_pm ON public.audit_logs
  FOR SELECT TO authenticated USING (public.is_director_or_pm());
CREATE POLICY audit_logs_insert_auth ON public.audit_logs
  FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid()::text);
