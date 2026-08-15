-- ============================================================================
-- deMONK Studio OS — COMPLETE PRODUCTION DATABASE SETUP (All Sprints & Features)
-- Execute this SINGLE script in your Supabase SQL Editor to set up the entire app.
-- ============================================================================

-- ── 1. EXTENSIONS ──────────────────────────────────────────────────────────
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ── 2. BASE CORE TABLES ───────────────────────────────────────────────────

-- USERS TABLE
CREATE TABLE IF NOT EXISTS users (
  id             TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  supabase_id    TEXT NOT NULL UNIQUE,
  name           TEXT NOT NULL,
  email          TEXT NOT NULL UNIQUE,
  role           TEXT NOT NULL DEFAULT 'DESIGNER', -- DIRECTOR | PM | DESIGNER | ENGINEER
  avatar_url     TEXT,
  hourly_rate_id TEXT,
  created_at     TIMESTAMPTZ DEFAULT NOW(),
  updated_at     TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE users ALTER COLUMN created_at SET DEFAULT NOW();
ALTER TABLE users ALTER COLUMN updated_at SET DEFAULT NOW();
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='users' AND policyname='users_all') THEN
    CREATE POLICY users_all ON users FOR ALL TO authenticated USING (true) WITH CHECK (true);
  END IF;
END $$;

-- GLOBAL RATES TABLE
CREATE TABLE IF NOT EXISTS global_rates (
  id          TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  role_name   TEXT NOT NULL UNIQUE,
  hourly_rate NUMERIC(10,2) NOT NULL,
  sort_order  INT DEFAULT 0,
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  updated_at  TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE global_rates ALTER COLUMN created_at SET DEFAULT NOW();
ALTER TABLE global_rates ALTER COLUMN updated_at SET DEFAULT NOW();
ALTER TABLE global_rates ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='global_rates' AND policyname='global_rates_all') THEN
    CREATE POLICY global_rates_all ON global_rates FOR ALL TO authenticated USING (true) WITH CHECK (true);
  END IF;
END $$;

-- RATE CARDS TABLE
CREATE TABLE IF NOT EXISTS rate_cards (
  id                     TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  service_type           TEXT NOT NULL,
  role_name              TEXT NOT NULL,
  hourly_rate            NUMERIC(10,2) NOT NULL,
  margin_pct             NUMERIC(5,2) NOT NULL DEFAULT 25.0,
  commission_pct         NUMERIC(5,2) NOT NULL DEFAULT 5.0,
  negotiation_buffer_pct NUMERIC(5,2) NOT NULL DEFAULT 10.0,
  is_default             BOOLEAN DEFAULT FALSE,
  created_at             TIMESTAMPTZ DEFAULT NOW(),
  updated_at             TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE rate_cards ALTER COLUMN created_at SET DEFAULT NOW();
ALTER TABLE rate_cards ALTER COLUMN updated_at SET DEFAULT NOW();
ALTER TABLE rate_cards ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='rate_cards' AND policyname='rate_cards_all') THEN
    CREATE POLICY rate_cards_all ON rate_cards FOR ALL TO authenticated USING (true) WITH CHECK (true);
  END IF;
END $$;

-- CLIENTS TABLE
CREATE TABLE IF NOT EXISTS clients (
  id                 TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  name               TEXT NOT NULL,
  contact_person     TEXT,
  designation        TEXT,
  phone              TEXT,
  email              TEXT,
  location           TEXT,
  industry           TEXT,
  gst_number         TEXT,
  relationship_stage TEXT NOT NULL DEFAULT 'PROSPECT', -- PROSPECT | ONBOARDED | ACTIVE | RETAINED | CHURNED
  ltv                NUMERIC(12,2) DEFAULT 0,
  health_score       INT DEFAULT 100,
  last_contact       TIMESTAMPTZ,
  follow_up_date     TIMESTAMPTZ,
  notes              TEXT,
  created_at         TIMESTAMPTZ DEFAULT NOW(),
  updated_at         TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE clients ALTER COLUMN created_at SET DEFAULT NOW();
ALTER TABLE clients ALTER COLUMN updated_at SET DEFAULT NOW();
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='clients' AND policyname='clients_all') THEN
    CREATE POLICY clients_all ON clients FOR ALL TO authenticated USING (true) WITH CHECK (true);
  END IF;
END $$;

-- PROJECTS TABLE
CREATE TABLE IF NOT EXISTS projects (
  id                       TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  client_id                TEXT REFERENCES clients(id) ON DELETE CASCADE,
  name                     TEXT NOT NULL,
  service_type             TEXT NOT NULL,
  project_type             TEXT NOT NULL DEFAULT 'PROJECT',
  status                   TEXT NOT NULL DEFAULT 'LEAD',
  health                   TEXT NOT NULL DEFAULT 'GREEN',
  currency                 TEXT NOT NULL DEFAULT 'INR',
  exchange_rate            NUMERIC(10,4) DEFAULT 1.0,
  total_hours              NUMERIC(8,2) DEFAULT 0,
  direct_labour_cost       NUMERIC(12,2) DEFAULT 0,
  profit_margin_pct        NUMERIC(5,2) DEFAULT 25.0,
  profit_margin_amount     NUMERIC(12,2) DEFAULT 0,
  base_cost                NUMERIC(12,2) DEFAULT 0,
  commission_pct           NUMERIC(5,2) DEFAULT 5.0,
  commission_amount        NUMERIC(12,2) DEFAULT 0,
  subtotal_cost            NUMERIC(12,2) DEFAULT 0,
  negotiation_buffer_pct   NUMERIC(5,2) DEFAULT 10.0,
  negotiation_buffer_amount NUMERIC(12,2) DEFAULT 0,
  final_cost_before_neg    NUMERIC(12,2) DEFAULT 0,
  quoted_price             NUMERIC(12,2) DEFAULT 0,
  floor_price              NUMERIC(12,2) DEFAULT 0,
  gst_rate                 NUMERIC(5,2) DEFAULT 18.0,
  is_locked                BOOLEAN DEFAULT FALSE,
  spawned_from_template_id TEXT,
  created_at               TIMESTAMPTZ DEFAULT NOW(),
  updated_at               TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE projects ALTER COLUMN created_at SET DEFAULT NOW();
ALTER TABLE projects ALTER COLUMN updated_at SET DEFAULT NOW();
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='projects' AND policyname='projects_all') THEN
    CREATE POLICY projects_all ON projects FOR ALL TO authenticated USING (true) WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='projects' AND policyname='projects_anon_read') THEN
    CREATE POLICY projects_anon_read ON projects FOR SELECT TO anon USING (true);
  END IF;
END $$;

-- PROJECT STAGES TABLE
CREATE TABLE IF NOT EXISTS project_stages (
  id                  TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  project_id          TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  stage_name          TEXT NOT NULL,
  role_name           TEXT NOT NULL,
  hrs_per_person      NUMERIC(8,2) NOT NULL DEFAULT 0,
  num_people          INT NOT NULL DEFAULT 1,
  total_hours         NUMERIC(8,2) NOT NULL DEFAULT 0,
  hourly_rate         NUMERIC(10,2) NOT NULL DEFAULT 0,
  stage_cost          NUMERIC(12,2) NOT NULL DEFAULT 0,
  sort_order          INT DEFAULT 0,
  progress            NUMERIC(5,2) DEFAULT 0,
  start_date          DATE,
  end_date            DATE,
  template_eligible   BOOLEAN DEFAULT FALSE,
  hours_reduction_pct NUMERIC(5,2) DEFAULT 0,
  created_at          TIMESTAMPTZ DEFAULT NOW(),
  updated_at          TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE project_stages ALTER COLUMN created_at SET DEFAULT NOW();
ALTER TABLE project_stages ALTER COLUMN updated_at SET DEFAULT NOW();
ALTER TABLE project_stages ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='project_stages' AND policyname='stages_all') THEN
    CREATE POLICY stages_all ON project_stages FOR ALL TO authenticated USING (true) WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='project_stages' AND policyname='stages_anon_read') THEN
    CREATE POLICY stages_anon_read ON project_stages FOR SELECT TO anon USING (true);
  END IF;
END $$;

-- TASKS TABLE
CREATE TABLE IF NOT EXISTS tasks (
  id              TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  project_id      TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  stage_id        TEXT REFERENCES project_stages(id) ON DELETE SET NULL,
  assignee_id     TEXT REFERENCES users(id) ON DELETE SET NULL,
  name            TEXT NOT NULL,
  description     TEXT,
  status          TEXT NOT NULL DEFAULT 'TODO',
  priority        TEXT NOT NULL DEFAULT 'P2',
  estimated_hours NUMERIC(8,2) DEFAULT 0,
  actual_hours    NUMERIC(8,2) DEFAULT 0,
  due_date        DATE,
  sort_order      INT DEFAULT 0,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE tasks ALTER COLUMN created_at SET DEFAULT NOW();
ALTER TABLE tasks ALTER COLUMN updated_at SET DEFAULT NOW();
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='tasks' AND policyname='tasks_all') THEN
    CREATE POLICY tasks_all ON tasks FOR ALL TO authenticated USING (true) WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='tasks' AND policyname='tasks_anon_read') THEN
    CREATE POLICY tasks_anon_read ON tasks FOR SELECT TO anon USING (true);
  END IF;
END $$;

-- SUBTASKS TABLE
CREATE TABLE IF NOT EXISTS subtasks (
  id         TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  task_id    TEXT NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  project_id TEXT REFERENCES projects(id) ON DELETE CASCADE,
  name       TEXT NOT NULL,
  is_done    BOOLEAN DEFAULT FALSE,
  sort_order INT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE subtasks ALTER COLUMN created_at SET DEFAULT NOW();
ALTER TABLE subtasks ALTER COLUMN updated_at SET DEFAULT NOW();
ALTER TABLE subtasks ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='subtasks' AND policyname='subtasks_all') THEN
    CREATE POLICY subtasks_all ON subtasks FOR ALL TO authenticated USING (true) WITH CHECK (true);
  END IF;
END $$;

-- MICROTASKS TABLE
CREATE TABLE IF NOT EXISTS microtasks (
  id          TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  subtask_id  TEXT NOT NULL REFERENCES subtasks(id) ON DELETE CASCADE,
  name        TEXT NOT NULL,
  is_done     BOOLEAN DEFAULT FALSE,
  sort_order  INT DEFAULT 0,
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  updated_at  TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE microtasks ALTER COLUMN created_at SET DEFAULT NOW();
ALTER TABLE microtasks ALTER COLUMN updated_at SET DEFAULT NOW();
ALTER TABLE microtasks ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='microtasks' AND policyname='microtasks_all') THEN
    CREATE POLICY microtasks_all ON microtasks FOR ALL TO authenticated USING (true) WITH CHECK (true);
  END IF;
END $$;

-- TIMELOGS TABLE
CREATE TABLE IF NOT EXISTS timelogs (
  id           TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  project_id   TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  user_id      TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  task_id      TEXT REFERENCES tasks(id) ON DELETE SET NULL,
  stage_id     TEXT REFERENCES project_stages(id) ON DELETE SET NULL,
  hours_logged NUMERIC(8,2) NOT NULL,
  log_date     DATE NOT NULL DEFAULT CURRENT_DATE,
  notes        TEXT,
  created_at   TIMESTAMPTZ DEFAULT NOW(),
  updated_at   TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE timelogs ALTER COLUMN created_at SET DEFAULT NOW();
ALTER TABLE timelogs ALTER COLUMN updated_at SET DEFAULT NOW();
ALTER TABLE timelogs ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='timelogs' AND policyname='timelogs_all') THEN
    CREATE POLICY timelogs_all ON timelogs FOR ALL TO authenticated USING (true) WITH CHECK (true);
  END IF;
END $$;

-- INVOICES TABLE
CREATE TABLE IF NOT EXISTS invoices (
  id             TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  project_id     TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  invoice_number TEXT NOT NULL UNIQUE,
  milestone_name TEXT NOT NULL,
  amount         NUMERIC(12,2) NOT NULL,
  gst_rate       NUMERIC(5,2) DEFAULT 18.0,
  cgst_amount    NUMERIC(12,2) DEFAULT 0,
  sgst_amount    NUMERIC(12,2) DEFAULT 0,
  igst_amount    NUMERIC(12,2) DEFAULT 0,
  total_amount   NUMERIC(12,2) NOT NULL,
  status         TEXT NOT NULL DEFAULT 'NOT_INVOICED',
  due_date       DATE,
  paid_date      DATE,
  notes          TEXT,
  created_at     TIMESTAMPTZ DEFAULT NOW(),
  updated_at     TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE invoices ALTER COLUMN created_at SET DEFAULT NOW();
ALTER TABLE invoices ALTER COLUMN updated_at SET DEFAULT NOW();
ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='invoices' AND policyname='invoices_all') THEN
    CREATE POLICY invoices_all ON invoices FOR ALL TO authenticated USING (true) WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='invoices' AND policyname='invoices_anon_read') THEN
    CREATE POLICY invoices_anon_read ON invoices FOR SELECT TO anon USING (true);
  END IF;
END $$;

-- BRIEFS TABLE
CREATE TABLE IF NOT EXISTS briefs (
  id              TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  project_id      TEXT NOT NULL UNIQUE REFERENCES projects(id) ON DELETE CASCADE,
  client_id       TEXT REFERENCES clients(id) ON DELETE CASCADE,
  content_json    JSONB NOT NULL DEFAULT '{}'::jsonb,
  status          TEXT NOT NULL DEFAULT 'DRAFT',
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE briefs ALTER COLUMN created_at SET DEFAULT NOW();
ALTER TABLE briefs ALTER COLUMN updated_at SET DEFAULT NOW();
ALTER TABLE briefs ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='briefs' AND policyname='briefs_all') THEN
    CREATE POLICY briefs_all ON briefs FOR ALL TO authenticated USING (true) WITH CHECK (true);
  END IF;
END $$;

-- CHECKLIST ITEMS (Karma)
CREATE TABLE IF NOT EXISTS checklist_items (
  id         TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  phase      TEXT NOT NULL,
  item_text  TEXT NOT NULL,
  is_checked BOOLEAN DEFAULT FALSE,
  sort_order INT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE checklist_items ALTER COLUMN created_at SET DEFAULT NOW();
ALTER TABLE checklist_items ALTER COLUMN updated_at SET DEFAULT NOW();
ALTER TABLE checklist_items ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='checklist_items' AND policyname='checklist_all') THEN
    CREATE POLICY checklist_all ON checklist_items FOR ALL TO authenticated USING (true) WITH CHECK (true);
  END IF;
END $$;

-- ── 3. EXTENDED MODULES (Sprints 8, 9, Procurement, Contracts, Audit) ──────

-- EXPENSES TABLE
CREATE TABLE IF NOT EXISTS expenses (
  id           TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  project_id   TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  category     TEXT NOT NULL DEFAULT 'OTHER',
  description  TEXT NOT NULL,
  vendor       TEXT,
  amount       NUMERIC(12,2) NOT NULL DEFAULT 0,
  expense_date DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at   TIMESTAMPTZ DEFAULT NOW(),
  updated_at   TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE expenses ALTER COLUMN created_at SET DEFAULT NOW();
ALTER TABLE expenses ALTER COLUMN updated_at SET DEFAULT NOW();
ALTER TABLE expenses ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='expenses' AND policyname='expenses_all') THEN
    CREATE POLICY expenses_all ON expenses FOR ALL TO authenticated USING (true) WITH CHECK (true);
  END IF;
END $$;

-- ASSETS TABLE
CREATE TABLE IF NOT EXISTS assets (
  id           TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  project_id   TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  name         TEXT NOT NULL,
  asset_type   TEXT NOT NULL DEFAULT 'LINK',
  url          TEXT,
  category     TEXT NOT NULL DEFAULT 'GENERAL',
  created_at   TIMESTAMPTZ DEFAULT NOW(),
  updated_at   TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE assets ALTER COLUMN created_at SET DEFAULT NOW();
ALTER TABLE assets ALTER COLUMN updated_at SET DEFAULT NOW();
ALTER TABLE assets ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='assets' AND policyname='assets_all') THEN
    CREATE POLICY assets_all ON assets FOR ALL TO authenticated USING (true) WITH CHECK (true);
  END IF;
END $$;

-- CLIENT SHARE TOKENS
CREATE TABLE IF NOT EXISTS client_share_tokens (
  id               TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  project_id       TEXT NOT NULL UNIQUE REFERENCES projects(id) ON DELETE CASCADE,
  token            TEXT NOT NULL UNIQUE DEFAULT gen_random_uuid()::text,
  is_active        BOOLEAN DEFAULT TRUE,
  show_financials  BOOLEAN DEFAULT FALSE,
  created_at       TIMESTAMPTZ DEFAULT NOW(),
  updated_at       TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE client_share_tokens ALTER COLUMN created_at SET DEFAULT NOW();
ALTER TABLE client_share_tokens ALTER COLUMN updated_at SET DEFAULT NOW();
ALTER TABLE client_share_tokens ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='client_share_tokens' AND policyname='share_tokens_all') THEN
    CREATE POLICY share_tokens_all ON client_share_tokens FOR ALL TO authenticated USING (true) WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='client_share_tokens' AND policyname='share_tokens_anon_read') THEN
    CREATE POLICY share_tokens_anon_read ON client_share_tokens FOR SELECT TO anon USING (is_active = true);
  END IF;
END $$;

-- NOTIFICATIONS TABLE
CREATE TABLE IF NOT EXISTS notifications (
  id           TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  user_id      TEXT NOT NULL,
  type         TEXT NOT NULL DEFAULT 'GENERAL',
  title        TEXT NOT NULL,
  body         TEXT,
  link         TEXT,
  is_read      BOOLEAN DEFAULT FALSE,
  created_at   TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE notifications ALTER COLUMN created_at SET DEFAULT NOW();
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='notifications' AND policyname='notifications_all') THEN
    CREATE POLICY notifications_all ON notifications FOR ALL TO authenticated USING (true) WITH CHECK (true);
  END IF;
END $$;

-- ATTENDANCE TABLE
CREATE TABLE IF NOT EXISTS attendance (
  id           TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  user_id      TEXT NOT NULL,
  date         DATE NOT NULL DEFAULT CURRENT_DATE,
  check_in     TIMESTAMPTZ,
  check_out    TIMESTAMPTZ,
  status       TEXT DEFAULT 'PRESENT',
  notes        TEXT,
  created_at   TIMESTAMPTZ DEFAULT NOW(),
  updated_at   TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, date)
);
ALTER TABLE attendance ALTER COLUMN created_at SET DEFAULT NOW();
ALTER TABLE attendance ALTER COLUMN updated_at SET DEFAULT NOW();
ALTER TABLE attendance ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='attendance' AND policyname='attendance_all') THEN
    CREATE POLICY attendance_all ON attendance FOR ALL TO authenticated USING (true) WITH CHECK (true);
  END IF;
END $$;

-- LEAVE REQUESTS TABLE
CREATE TABLE IF NOT EXISTS leave_requests (
  id           TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  user_id      TEXT NOT NULL,
  leave_type   TEXT NOT NULL DEFAULT 'CASUAL',
  start_date   DATE NOT NULL,
  end_date     DATE NOT NULL,
  reason       TEXT,
  status       TEXT DEFAULT 'PENDING',
  approved_by  TEXT,
  created_at   TIMESTAMPTZ DEFAULT NOW(),
  updated_at   TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE leave_requests ALTER COLUMN created_at SET DEFAULT NOW();
ALTER TABLE leave_requests ALTER COLUMN updated_at SET DEFAULT NOW();
ALTER TABLE leave_requests ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='leave_requests' AND policyname='leave_requests_all') THEN
    CREATE POLICY leave_requests_all ON leave_requests FOR ALL TO authenticated USING (true) WITH CHECK (true);
  END IF;
END $$;

-- RETAINER MONTHS TABLE
CREATE TABLE IF NOT EXISTS retainer_months (
  id              TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  project_id      TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  month           TEXT NOT NULL,
  hours_allocated NUMERIC(8,2) NOT NULL DEFAULT 0,
  hours_used      NUMERIC(8,2) DEFAULT 0,
  rollover_hours  NUMERIC(8,2) DEFAULT 0,
  invoiced        BOOLEAN DEFAULT FALSE,
  notes           TEXT,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(project_id, month)
);
ALTER TABLE retainer_months ALTER COLUMN created_at SET DEFAULT NOW();
ALTER TABLE retainer_months ALTER COLUMN updated_at SET DEFAULT NOW();
ALTER TABLE retainer_months ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='retainer_months' AND policyname='retainer_months_all') THEN
    CREATE POLICY retainer_months_all ON retainer_months FOR ALL TO authenticated USING (true) WITH CHECK (true);
  END IF;
END $$;

-- CLIENT REVIEWS TABLE
CREATE TABLE IF NOT EXISTS client_reviews (
  id            TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  project_id    TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  share_token   TEXT NOT NULL,
  asset_id      TEXT,
  status        TEXT NOT NULL DEFAULT 'PENDING',
  comment       TEXT NOT NULL,
  coord_x       NUMERIC,
  coord_y       NUMERIC,
  reviewer_name TEXT NOT NULL,
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE client_reviews ALTER COLUMN created_at SET DEFAULT NOW();
ALTER TABLE client_reviews ALTER COLUMN updated_at SET DEFAULT NOW();
ALTER TABLE client_reviews ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='client_reviews' AND policyname='reviews_all') THEN
    CREATE POLICY reviews_all ON client_reviews FOR ALL TO authenticated USING (true) WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='client_reviews' AND policyname='reviews_anon_read_write') THEN
    CREATE POLICY reviews_anon_read_write ON client_reviews FOR ALL TO anon USING (true) WITH CHECK (true);
  END IF;
END $$;

-- PURCHASE ORDERS TABLE (Industrial & CMF)
CREATE TABLE IF NOT EXISTS purchase_orders (
  id            TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  project_id    TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  po_number     TEXT NOT NULL UNIQUE,
  vendor_name   TEXT NOT NULL,
  vendor_email  TEXT,
  vendor_phone  TEXT,
  description   TEXT,
  category      TEXT NOT NULL DEFAULT 'PROTOTYPE',
  amount        NUMERIC(12,2) NOT NULL DEFAULT 0,
  currency      TEXT NOT NULL DEFAULT 'INR',
  status        TEXT NOT NULL DEFAULT 'ISSUED',
  delivery_date DATE,
  items_json    JSONB DEFAULT '[]'::jsonb,
  notes         TEXT,
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE purchase_orders ALTER COLUMN created_at SET DEFAULT NOW();
ALTER TABLE purchase_orders ALTER COLUMN updated_at SET DEFAULT NOW();
ALTER TABLE purchase_orders ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='purchase_orders' AND policyname='po_all') THEN
    CREATE POLICY po_all ON purchase_orders FOR ALL TO authenticated USING (true) WITH CHECK (true);
  END IF;
END $$;

-- SOW & CONTRACTS TABLE
CREATE TABLE IF NOT EXISTS contracts (
  id                    TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  project_id            TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  client_id             TEXT REFERENCES clients(id) ON DELETE SET NULL,
  contract_type         TEXT NOT NULL DEFAULT 'SOW',
  contract_number       TEXT NOT NULL UNIQUE,
  title                 TEXT NOT NULL,
  status                TEXT NOT NULL DEFAULT 'DRAFT',
  currency              TEXT NOT NULL DEFAULT 'INR',
  total_contract_value  NUMERIC(12,2) NOT NULL DEFAULT 0,
  scope_markdown        TEXT,
  terms_and_conditions  TEXT,
  signing_token         TEXT NOT NULL UNIQUE DEFAULT gen_random_uuid()::text,
  signed_at             TIMESTAMPTZ,
  created_at            TIMESTAMPTZ DEFAULT NOW(),
  updated_at            TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE contracts ALTER COLUMN created_at SET DEFAULT NOW();
ALTER TABLE contracts ALTER COLUMN updated_at SET DEFAULT NOW();
ALTER TABLE contracts ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='contracts' AND policyname='contracts_all') THEN
    CREATE POLICY contracts_all ON contracts FOR ALL TO authenticated USING (true) WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='contracts' AND policyname='contracts_anon_sign') THEN
    CREATE POLICY contracts_anon_sign ON contracts FOR ALL TO anon USING (true) WITH CHECK (true);
  END IF;
END $$;

-- CONTRACT SIGNATURES TABLE
CREATE TABLE IF NOT EXISTS contract_signatures (
  id               TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  contract_id      TEXT NOT NULL REFERENCES contracts(id) ON DELETE CASCADE,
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

-- AUDIT LOGS TABLE
CREATE TABLE IF NOT EXISTS audit_logs (
  id            TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  user_id       TEXT NOT NULL,
  user_email    TEXT,
  action        TEXT NOT NULL,
  resource_type TEXT NOT NULL,
  resource_id   TEXT,
  ip_address    TEXT,
  user_agent    TEXT,
  status        TEXT NOT NULL DEFAULT 'SUCCESS',
  details_json  JSONB DEFAULT '{}'::jsonb,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE audit_logs ALTER COLUMN created_at SET DEFAULT NOW();
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='audit_logs' AND policyname='audit_logs_all') THEN
    CREATE POLICY audit_logs_all ON audit_logs FOR ALL TO authenticated USING (true) WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='audit_logs' AND policyname='audit_logs_anon_insert') THEN
    CREATE POLICY audit_logs_anon_insert ON audit_logs FOR INSERT TO anon WITH CHECK (true);
  END IF;
END $$;

-- ── 4. DEFAULT GLOBAL RATES SEED (Explicit created_at / updated_at) ────────
INSERT INTO global_rates (id, role_name, hourly_rate, sort_order, created_at, updated_at)
VALUES
  ('gr-01', 'Director', 2500, 0, NOW(), NOW()),
  ('gr-02', 'Project Manager', 2000, 1, NOW(), NOW()),
  ('gr-03', 'Designer', 1500, 2, NOW(), NOW()),
  ('gr-04', 'Engineer', 1800, 3, NOW(), NOW())
ON CONFLICT (role_name) DO UPDATE SET
  hourly_rate = EXCLUDED.hourly_rate,
  updated_at = NOW();

SELECT 'deMONK Studio OS — COMPLETE Database Setup & Rates Initialized Successfully!' AS final_result;
