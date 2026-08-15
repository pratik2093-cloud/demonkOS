-- ================================================================
-- deMONK Studio OS — COMPLETE FIX Migration v3
-- Uses TEXT for IDs (matching the existing DB schema)
-- Paste into Supabase SQL Editor → Run
-- https://supabase.com/dashboard/project/zrinrtobzklsqjcuyjms/sql/new
-- ================================================================

-- ── FIX 1: Add missing DEFAULT to existing tables ────────────────
-- (gen_random_uuid()::text gives a UUID string in text columns)
ALTER TABLE tasks    ALTER COLUMN updated_at SET DEFAULT NOW();
ALTER TABLE clients  ALTER COLUMN updated_at SET DEFAULT NOW();
ALTER TABLE projects ALTER COLUMN updated_at SET DEFAULT NOW();

-- ── FIX 2: Add missing columns to tasks ──────────────────────────
ALTER TABLE tasks
  ADD COLUMN IF NOT EXISTS description    TEXT,
  ADD COLUMN IF NOT EXISTS parent_task_id TEXT,
  ADD COLUMN IF NOT EXISTS priority       TEXT DEFAULT 'MEDIUM',
  ADD COLUMN IF NOT EXISTS sort_order     INTEGER DEFAULT 0;

-- ── FIX 3: Add missing columns to timelogs ───────────────────────
ALTER TABLE timelogs
  ADD COLUMN IF NOT EXISTS description TEXT,
  ADD COLUMN IF NOT EXISTS sub_task_id TEXT;

-- ── FIX 4: Add missing columns to clients ────────────────────────
ALTER TABLE clients
  ADD COLUMN IF NOT EXISTS is_inter_state         BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS communication_log_json JSONB DEFAULT '[]'::jsonb;

-- ── FIX 5: Add template fields to projects ───────────────────────
ALTER TABLE projects
  ADD COLUMN IF NOT EXISTS is_template_master       BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS spawned_from_template_id TEXT;

-- ── FIX 6: Create subtasks table (TEXT ids — no FK constraints) ──
-- We skip FK constraints since existing id columns are TEXT not UUID
CREATE TABLE IF NOT EXISTS subtasks (
  id              TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  task_id         TEXT NOT NULL,
  project_id      TEXT,
  name            TEXT NOT NULL,
  description     TEXT,
  status          TEXT NOT NULL DEFAULT 'TODO',
  assigned_to     TEXT,
  estimated_hours NUMERIC(8,2) DEFAULT 0,
  sort_order      INTEGER DEFAULT 0,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);

-- ── FIX 7: Create microtasks table (TEXT ids) ────────────────────
CREATE TABLE IF NOT EXISTS microtasks (
  id         TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  subtask_id TEXT NOT NULL,
  task_id    TEXT,
  project_id TEXT,
  name       TEXT NOT NULL,
  is_done    BOOLEAN DEFAULT FALSE,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ── FIX 8: Enable RLS ────────────────────────────────────────────
ALTER TABLE subtasks   ENABLE ROW LEVEL SECURITY;
ALTER TABLE microtasks ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='subtasks' AND policyname='subtasks_all') THEN
    CREATE POLICY subtasks_all ON subtasks FOR ALL TO authenticated USING (true) WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='microtasks' AND policyname='microtasks_all') THEN
    CREATE POLICY microtasks_all ON microtasks FOR ALL TO authenticated USING (true) WITH CHECK (true);
  END IF;
END $$;

-- ── FIX 9: Indexes ───────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_subtasks_task_id      ON subtasks(task_id);
CREATE INDEX IF NOT EXISTS idx_subtasks_project_id   ON subtasks(project_id);
CREATE INDEX IF NOT EXISTS idx_microtasks_subtask_id ON microtasks(subtask_id);
CREATE INDEX IF NOT EXISTS idx_microtasks_task_id    ON microtasks(task_id);
CREATE INDEX IF NOT EXISTS idx_timelogs_sub_task_id  ON timelogs(sub_task_id);

-- ── ALL DONE ─────────────────────────────────────────────────────
SELECT 'Migration complete!' AS status;
