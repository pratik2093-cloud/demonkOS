-- Sprint 9 Migration: Notifications, Team Attendance & Leave, Retainer Billing, Client Visual Proofing

-- ── 1. NOTIFICATIONS TABLE ──────────────────────────────────────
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

-- ── 2. TEAM ATTENDANCE & LEAVE TABLES ───────────────────────────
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
CREATE INDEX IF NOT EXISTS idx_leave_requests_status ON leave_requests(status);

-- ── 3. RETAINER BILLING ─────────────────────────────────────────
ALTER TABLE projects
  ADD COLUMN IF NOT EXISTS project_type TEXT DEFAULT 'PROJECT'; -- PROJECT | RETAINER | MAINTENANCE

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

-- ── 4. CLIENT VISUAL PROOFING & APPROVALS ───────────────────────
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
CREATE INDEX IF NOT EXISTS idx_client_reviews_token ON client_reviews(share_token);

SELECT 'Sprint 9 migration complete!' AS status;
