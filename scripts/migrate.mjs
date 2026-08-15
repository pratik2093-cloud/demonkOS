#!/usr/bin/env node
/**
 * deMONK Studio OS — Database Migration Runner
 * Runs missing DDL via Supabase Management API
 * Usage: node scripts/migrate.mjs
 */

const SUPABASE_URL = "https://zrinrtobzklsqjcuyjms.supabase.co"
const SERVICE_KEY  = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpyaW5ydG9iemtsc3FqY3V5am1zIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc4MzI1MjA4NywiZXhwIjoyMDk4ODI4MDg3fQ.vEBKH17LHehWNmu3ipjepCM7a05xhpXaH1uQJbIu0iY"
const PROJECT_REF  = "zrinrtobzklsqjcuyjms"

// Try Supabase Management API for running SQL
async function runSQL(sql) {
  // Method 1: Management API /query
  const res = await fetch(`https://api.supabase.com/v1/projects/${PROJECT_REF}/database/query`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${SERVICE_KEY}`,
    },
    body: JSON.stringify({ query: sql }),
  })
  const text = await res.text()
  return { status: res.status, body: text }
}

const MIGRATIONS = [
  { desc: "tasks.description",    sql: `ALTER TABLE tasks ADD COLUMN IF NOT EXISTS description TEXT` },
  { desc: "tasks.parent_task_id", sql: `ALTER TABLE tasks ADD COLUMN IF NOT EXISTS parent_task_id UUID` },
  { desc: "tasks.priority",       sql: `ALTER TABLE tasks ADD COLUMN IF NOT EXISTS priority TEXT DEFAULT 'MEDIUM'` },
  { desc: "tasks.sort_order",     sql: `ALTER TABLE tasks ADD COLUMN IF NOT EXISTS sort_order INTEGER DEFAULT 0` },
  { desc: "timelogs.description", sql: `ALTER TABLE timelogs ADD COLUMN IF NOT EXISTS description TEXT` },
  { desc: "clients.is_inter_state", sql: `ALTER TABLE clients ADD COLUMN IF NOT EXISTS is_inter_state BOOLEAN DEFAULT FALSE` },
  { desc: "CREATE subtasks", sql: `CREATE TABLE IF NOT EXISTS subtasks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    task_id UUID NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT,
    status TEXT NOT NULL DEFAULT 'TODO',
    assigned_to UUID REFERENCES users(id) ON DELETE SET NULL,
    estimated_hours NUMERIC(8,2) DEFAULT 0,
    sort_order INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
  )` },
  { desc: "subtasks RLS", sql: `ALTER TABLE subtasks ENABLE ROW LEVEL SECURITY` },
  { desc: "subtasks policy", sql: `DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='subtasks' AND policyname='subtasks_all') THEN
      CREATE POLICY subtasks_all ON subtasks FOR ALL TO authenticated USING (true) WITH CHECK (true);
    END IF;
  END $$` },
  { desc: "CREATE microtasks", sql: `CREATE TABLE IF NOT EXISTS microtasks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    subtask_id UUID NOT NULL REFERENCES subtasks(id) ON DELETE CASCADE,
    task_id UUID NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    is_done BOOLEAN DEFAULT FALSE,
    sort_order INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
  )` },
  { desc: "microtasks RLS", sql: `ALTER TABLE microtasks ENABLE ROW LEVEL SECURITY` },
  { desc: "microtasks policy", sql: `DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='microtasks' AND policyname='microtasks_all') THEN
      CREATE POLICY microtasks_all ON microtasks FOR ALL TO authenticated USING (true) WITH CHECK (true);
    END IF;
  END $$` },
  { desc: "timelogs.sub_task_id", sql: `ALTER TABLE timelogs ADD COLUMN IF NOT EXISTS sub_task_id UUID REFERENCES subtasks(id) ON DELETE SET NULL` },
  { desc: "idx_subtasks_task",    sql: `CREATE INDEX IF NOT EXISTS idx_subtasks_task_id ON subtasks(task_id)` },
  { desc: "idx_subtasks_proj",    sql: `CREATE INDEX IF NOT EXISTS idx_subtasks_project_id ON subtasks(project_id)` },
  { desc: "idx_microtasks_sub",   sql: `CREATE INDEX IF NOT EXISTS idx_microtasks_subtask_id ON microtasks(subtask_id)` },
  { desc: "idx_tasks_parent",     sql: `CREATE INDEX IF NOT EXISTS idx_tasks_parent_task_id ON tasks(parent_task_id)` },
]

console.log("🚀 Running deMONK Studio OS migrations...\n")

let ok = 0, fail = 0
for (const m of MIGRATIONS) {
  process.stdout.write(`  ${m.desc}... `)
  try {
    const { status, body } = await runSQL(m.sql)
    if (status === 200 || status === 201) {
      console.log("✅")
      ok++
    } else {
      // Parse error
      let errMsg = body
      try { errMsg = JSON.parse(body)?.message ?? body } catch {}
      if (errMsg.includes("already exists") || errMsg.includes("already defined")) {
        console.log("⏭  (already exists)")
        ok++
      } else {
        console.log(`❌ ${status}: ${errMsg.slice(0, 100)}`)
        fail++
      }
    }
  } catch (e) {
    console.log(`❌ ${e.message}`)
    fail++
  }
}

console.log(`\n✅ ${ok} succeeded  ❌ ${fail} failed`)
if (fail > 0) {
  console.log("\n⚠️  Some migrations failed. Run the SQL manually in Supabase SQL Editor:")
  console.log("   See: prisma/migrations/20260719_sprint2_missing_columns.sql")
  process.exit(1)
} else {
  console.log("\n🎉 All migrations applied successfully!")
}
