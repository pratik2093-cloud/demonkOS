-- ============================================================================
-- deMONK Studio OS — Master Complete Database Schema & Migration (Sprints 1-9+)
-- Run this single script in your Supabase SQL Editor to set up all tables, 
-- columns, indexes, and RLS policies cleanly.
-- ============================================================================

-- ── 1. CORE STUDIO & PROJECT EXTENSIONS ───────────────────────────────────
ALTER TABLE projects
  ADD COLUMN IF NOT EXISTS project_type TEXT DEFAULT 'PROJECT',           -- PROJECT | RETAINER | MAINTENANCE
  ADD COLUMN IF NOT EXISTS currency TEXT DEFAULT 'INR',                   -- INR | USD | EUR | GBP | AED
  ADD COLUMN IF NOT EXISTS exchange_rate NUMERIC(10,4) DEFAULT 1.0,
  ADD COLUMN IF NOT EXISTS spawned_from_template_id TEXT;

-- ── 2. SPRINT 8: EXPENSES & ASSET LIBRARY ─────────────────────────────────
CREATE TABLE IF NOT EXISTS expenses (
  id           TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  project_id   TEXT NOT NULL,
  category     TEXT NOT NULL DEFAULT 'OTHER', -- SOFTWARE | CONTRACTOR | VENDOR | TRAVEL | PRINTING | SUBSCRIPTIONS | OTHER
  description  TEXT NOT NULL,
  vendor       TEXT,
  amount       NUMERIC(12,2) NOT NULL DEFAULT 0,
  expense_date DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at   TIMESTAMPTZ DEFAULT NOW(),
  updated_at   TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE expenses ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='expenses' AND policyname='expenses_all') THEN
    CREATE POLICY expenses_all ON expenses FOR ALL TO authenticated USING (true) WITH CHECK (true);
  END IF;
END $$;
CREATE INDEX IF NOT EXISTS idx_expenses_project ON expenses(project_id);

CREATE TABLE IF NOT EXISTS assets (
  id           TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  project_id   TEXT NOT NULL,
  name         TEXT NOT NULL,
  asset_type   TEXT NOT NULL DEFAULT 'LINK', -- LINK | FIGMA | DRIVE | NOTION | GITHUB | YOUTUBE
  url          TEXT,
  category     TEXT NOT NULL DEFAULT 'GENERAL', -- MOODBOARD | DELIVERABLE | REFERENCE | GENERAL
  created_at   TIMESTAMPTZ DEFAULT NOW(),
  updated_at   TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE assets ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='assets' AND policyname='assets_all') THEN
    CREATE POLICY assets_all ON assets FOR ALL TO authenticated USING (true) WITH CHECK (true);
  END IF;
END $$;
CREATE INDEX IF NOT EXISTS idx_assets_project ON assets(project_id);

CREATE TABLE IF NOT EXISTS client_share_tokens (
  id               TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  project_id       TEXT NOT NULL UNIQUE,
  token            TEXT NOT NULL UNIQUE DEFAULT gen_random_uuid()::text,
  is_active        BOOLEAN DEFAULT TRUE,
  show_financials  BOOLEAN DEFAULT FALSE,
  created_at       TIMESTAMPTZ DEFAULT NOW(),
  updated_at       TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE client_share_tokens ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='client_share_tokens' AND policyname='share_tokens_all') THEN
    CREATE POLICY share_tokens_all ON client_share_tokens FOR ALL TO authenticated USING (true) WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='client_share_tokens' AND policyname='share_tokens_anon_read') THEN
    CREATE POLICY share_tokens_anon_read ON client_share_tokens FOR SELECT TO anon USING (is_active = true);
  END IF;
END $$;

-- ── 3. SPRINT 9A: NOTIFICATIONS CENTER ────────────────────────────────────
CREATE TABLE IF NOT EXISTS notifications (
  id           TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  user_id      TEXT NOT NULL,
  type         TEXT NOT NULL DEFAULT 'GENERAL', -- TASK_OVERDUE | BUDGET_WARNING | INVOICE_DUE | TASK_ASSIGNED | CLIENT_FEEDBACK | GENERAL
  title        TEXT NOT NULL,
  body         TEXT,
  link         TEXT,
  is_read      BOOLEAN DEFAULT FALSE,
  created_at   TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='notifications' AND policyname='notifications_all') THEN
    CREATE POLICY notifications_all ON notifications FOR ALL TO authenticated USING (true) WITH CHECK (true);
  END IF;
END $$;
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_is_read ON notifications(is_read);

-- ── 4. SPRINT 9B: TEAM ATTENDANCE & LEAVE ─────────────────────────────────
CREATE TABLE IF NOT EXISTS attendance (
  id           TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  user_id      TEXT NOT NULL,
  date         DATE NOT NULL DEFAULT CURRENT_DATE,
  check_in     TIMESTAMPTZ,
  check_out    TIMESTAMPTZ,
  status       TEXT DEFAULT 'PRESENT',  -- PRESENT | ABSENT | HALF_DAY | LEAVE
  notes        TEXT,
  created_at   TIMESTAMPTZ DEFAULT NOW(),
  updated_at   TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, date)
);
ALTER TABLE attendance ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='attendance' AND policyname='attendance_all') THEN
    CREATE POLICY attendance_all ON attendance FOR ALL TO authenticated USING (true) WITH CHECK (true);
  END IF;
END $$;
CREATE INDEX IF NOT EXISTS idx_attendance_user_date ON attendance(user_id, date);

CREATE TABLE IF NOT EXISTS leave_requests (
  id           TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  user_id      TEXT NOT NULL,
  leave_type   TEXT NOT NULL DEFAULT 'CASUAL',  -- SICK | CASUAL | PLANNED | COMP_OFF
  start_date   DATE NOT NULL,
  end_date     DATE NOT NULL,
  reason       TEXT,
  status       TEXT DEFAULT 'PENDING',  -- PENDING | APPROVED | REJECTED
  approved_by  TEXT,
  created_at   TIMESTAMPTZ DEFAULT NOW(),
  updated_at   TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE leave_requests ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='leave_requests' AND policyname='leave_requests_all') THEN
    CREATE POLICY leave_requests_all ON leave_requests FOR ALL TO authenticated USING (true) WITH CHECK (true);
  END IF;
END $$;
CREATE INDEX IF NOT EXISTS idx_leave_requests_user ON leave_requests(user_id);

-- ── 5. SPRINT 9C: RETAINER MONTHS ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS retainer_months (
  id              TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  project_id      TEXT NOT NULL,
  month           TEXT NOT NULL,  -- 'YYYY-MM' e.g. '2026-08'
  hours_allocated NUMERIC(8,2) NOT NULL DEFAULT 0,
  hours_used      NUMERIC(8,2) DEFAULT 0,
  rollover_hours  NUMERIC(8,2) DEFAULT 0,
  invoiced        BOOLEAN DEFAULT FALSE,
  notes           TEXT,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(project_id, month)
);
ALTER TABLE retainer_months ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='retainer_months' AND policyname='retainer_months_all') THEN
    CREATE POLICY retainer_months_all ON retainer_months FOR ALL TO authenticated USING (true) WITH CHECK (true);
  END IF;
END $$;
CREATE INDEX IF NOT EXISTS idx_retainer_months_project ON retainer_months(project_id);

-- ── 6. SPRINT 9D: CLIENT REVIEWS & VISUAL PROOFING ─────────────────────────
CREATE TABLE IF NOT EXISTS client_reviews (
  id            TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  project_id    TEXT NOT NULL,
  share_token   TEXT NOT NULL,
  asset_id      TEXT,
  status        TEXT NOT NULL DEFAULT 'PENDING',  -- APPROVED | NEEDS_REVISION | CHANGE_REQUEST | PENDING
  comment       TEXT NOT NULL,
  coord_x       NUMERIC,  -- 0-100 percentage
  coord_y       NUMERIC,  -- 0-100 percentage
  reviewer_name TEXT NOT NULL,
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE client_reviews ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='client_reviews' AND policyname='reviews_all') THEN
    CREATE POLICY reviews_all ON client_reviews FOR ALL TO authenticated USING (true) WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='client_reviews' AND policyname='reviews_anon_read_write') THEN
    CREATE POLICY reviews_anon_read_write ON client_reviews FOR ALL TO anon USING (true) WITH CHECK (true);
  END IF;
END $$;
CREATE INDEX IF NOT EXISTS idx_client_reviews_project ON client_reviews(project_id);

-- ── 7. ADVANCED: VENDOR PURCHASE ORDERS (INDUSTRIAL DESIGN & CMF) ─────────
CREATE TABLE IF NOT EXISTS purchase_orders (
  id            TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  project_id    TEXT NOT NULL,
  po_number     TEXT NOT NULL UNIQUE,
  vendor_name   TEXT NOT NULL,
  vendor_email  TEXT,
  vendor_phone  TEXT,
  description   TEXT,
  category      TEXT NOT NULL DEFAULT 'PROTOTYPE', -- PROTOTYPE | 3D_PRINT | CNC_FABRICATION | CMF_MATERIAL | PRINT_PROOF | TOOLING | OTHER
  amount        NUMERIC(12,2) NOT NULL DEFAULT 0,
  currency      TEXT NOT NULL DEFAULT 'INR',
  status        TEXT NOT NULL DEFAULT 'ISSUED', -- DRAFT | ISSUED | IN_PRODUCTION | DELIVERED | PAID | CANCELLED
  delivery_date DATE,
  items_json    JSONB DEFAULT '[]'::jsonb,
  notes         TEXT,
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE purchase_orders ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='purchase_orders' AND policyname='po_all') THEN
    CREATE POLICY po_all ON purchase_orders FOR ALL TO authenticated USING (true) WITH CHECK (true);
  END IF;
END $$;
CREATE INDEX IF NOT EXISTS idx_purchase_orders_project ON purchase_orders(project_id);

-- ── 8. ADVANCED: SOW, CONTRACTS & DIGITAL E-SIGNATURES ────────────────────
CREATE TABLE IF NOT EXISTS contracts (
  id                    TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  project_id            TEXT NOT NULL,
  client_id             TEXT,
  contract_type         TEXT NOT NULL DEFAULT 'SOW', -- SOW | MSA | CHANGE_ORDER | NDA
  contract_number       TEXT NOT NULL UNIQUE,
  title                 TEXT NOT NULL,
  status                TEXT NOT NULL DEFAULT 'DRAFT', -- DRAFT | SENT | VIEWED | SIGNED | SUPERSEDED | CANCELLED
  currency              TEXT NOT NULL DEFAULT 'INR',
  total_contract_value  NUMERIC(12,2) NOT NULL DEFAULT 0,
  scope_markdown        TEXT,
  terms_and_conditions  TEXT,
  signing_token         TEXT NOT NULL UNIQUE DEFAULT gen_random_uuid()::text,
  signed_at             TIMESTAMPTZ,
  created_at            TIMESTAMPTZ DEFAULT NOW(),
  updated_at            TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE contracts ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='contracts' AND policyname='contracts_all') THEN
    CREATE POLICY contracts_all ON contracts FOR ALL TO authenticated USING (true) WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='contracts' AND policyname='contracts_anon_sign') THEN
    CREATE POLICY contracts_anon_sign ON contracts FOR ALL TO anon USING (true) WITH CHECK (true);
  END IF;
END $$;
CREATE INDEX IF NOT EXISTS idx_contracts_project ON contracts(project_id);
CREATE INDEX IF NOT EXISTS idx_contracts_token ON contracts(signing_token);

CREATE TABLE IF NOT EXISTS contract_signatures (
  id               TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  contract_id      TEXT NOT NULL,
  signer_name      TEXT NOT NULL,
  signer_email     TEXT NOT NULL,
  signer_title     TEXT,
  signature_image  TEXT NOT NULL,
  document_sha256  TEXT NOT NULL,
  signed_at        TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE contract_signatures ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='contract_signatures' AND policyname='signatures_all') THEN
    CREATE POLICY signatures_all ON contract_signatures FOR ALL TO authenticated USING (true) WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='contract_signatures' AND policyname='signatures_anon') THEN
    CREATE POLICY signatures_anon ON contract_signatures FOR ALL TO anon USING (true) WITH CHECK (true);
  END IF;
END $$;

-- ── 9. SYSTEM AUDIT & SECURITY LOGS ──────────────────────────────────────
CREATE TABLE IF NOT EXISTS audit_logs (
  id            TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  user_id       TEXT NOT NULL,
  user_email    TEXT,
  action        TEXT NOT NULL, -- USER_LOGIN | PROJECT_CREATED | INVOICE_GENERATED | CONTRACT_SIGNED | SECURITY_ANOMALY etc.
  resource_type TEXT NOT NULL,
  resource_id   TEXT,
  ip_address    TEXT,
  user_agent    TEXT,
  status        TEXT NOT NULL DEFAULT 'SUCCESS', -- SUCCESS | WARNING | SECURITY_ALERT | FAILED
  details_json  JSONB DEFAULT '{}'::jsonb,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='audit_logs' AND policyname='audit_logs_all') THEN
    CREATE POLICY audit_logs_all ON audit_logs FOR ALL TO authenticated USING (true) WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='audit_logs' AND policyname='audit_logs_anon_insert') THEN
    CREATE POLICY audit_logs_anon_insert ON audit_logs FOR INSERT TO anon WITH CHECK (true);
  END IF;
END $$;
CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON audit_logs(action);
CREATE INDEX IF NOT EXISTS idx_audit_logs_user ON audit_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON audit_logs(created_at DESC);

SELECT 'deMONK Studio OS — Master Complete Database Schema Successfully Initialized!' AS result;
