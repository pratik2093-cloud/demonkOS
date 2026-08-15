-- Sprint 8: Expense Tracker, Asset Library, Client Share Link, Gantt
-- Run this in Supabase SQL Editor BEFORE the Next.js changes

-- ── EXPENSES TABLE ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS expenses (
  id           TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  project_id   TEXT NOT NULL,
  category     TEXT NOT NULL DEFAULT 'OTHER',
  description  TEXT NOT NULL,
  vendor       TEXT,
  amount       NUMERIC(12,2) NOT NULL DEFAULT 0,
  currency     TEXT DEFAULT 'INR',
  expense_date DATE NOT NULL DEFAULT CURRENT_DATE,
  receipt_url  TEXT,
  added_by     TEXT,
  created_at   TIMESTAMPTZ DEFAULT NOW(),
  updated_at   TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE expenses ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='expenses' AND policyname='expenses_all') THEN
    CREATE POLICY expenses_all ON expenses FOR ALL TO authenticated USING (true) WITH CHECK (true);
  END IF;
END $$;
CREATE INDEX IF NOT EXISTS idx_expenses_project_id ON expenses(project_id);

-- ── ASSETS TABLE (links + file metadata) ───────────────────────
CREATE TABLE IF NOT EXISTS assets (
  id           TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  project_id   TEXT NOT NULL,
  name         TEXT NOT NULL,
  asset_type   TEXT NOT NULL DEFAULT 'LINK',  -- LINK | FILE | FIGMA | DRIVE | NOTION
  url          TEXT,
  file_path    TEXT,     -- supabase storage path if uploaded
  file_size    INTEGER,
  mime_type    TEXT,
  thumbnail_url TEXT,
  category     TEXT DEFAULT 'GENERAL',  -- MOODBOARD | DELIVERABLE | REFERENCE | GENERAL
  added_by     TEXT,
  created_at   TIMESTAMPTZ DEFAULT NOW(),
  updated_at   TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE assets ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='assets' AND policyname='assets_all') THEN
    CREATE POLICY assets_all ON assets FOR ALL TO authenticated USING (true) WITH CHECK (true);
  END IF;
END $$;
CREATE INDEX IF NOT EXISTS idx_assets_project_id ON assets(project_id);

-- ── CLIENT SHARE TOKENS TABLE ───────────────────────────────────
CREATE TABLE IF NOT EXISTS client_share_tokens (
  id           TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  project_id   TEXT NOT NULL UNIQUE,
  token        TEXT NOT NULL UNIQUE DEFAULT gen_random_uuid()::text,
  is_active    BOOLEAN DEFAULT TRUE,
  show_financials BOOLEAN DEFAULT FALSE,  -- whether to show invoice amounts
  created_at   TIMESTAMPTZ DEFAULT NOW(),
  updated_at   TIMESTAMPTZ DEFAULT NOW()
);

-- Public read access for share tokens (no auth needed for public client view)
ALTER TABLE client_share_tokens ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='client_share_tokens' AND policyname='tokens_auth') THEN
    CREATE POLICY tokens_auth ON client_share_tokens FOR ALL TO authenticated USING (true) WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='client_share_tokens' AND policyname='tokens_anon_read') THEN
    CREATE POLICY tokens_anon_read ON client_share_tokens FOR SELECT TO anon USING (is_active = true);
  END IF;
END $$;
CREATE INDEX IF NOT EXISTS idx_share_tokens_token ON client_share_tokens(token);

-- ── ADD DATES TO project_stages FOR GANTT ──────────────────────
ALTER TABLE project_stages
  ADD COLUMN IF NOT EXISTS start_date DATE,
  ADD COLUMN IF NOT EXISTS end_date   DATE,
  ADD COLUMN IF NOT EXISTS progress   INTEGER DEFAULT 0;

SELECT 'Sprint 8 migration complete!' AS status;
