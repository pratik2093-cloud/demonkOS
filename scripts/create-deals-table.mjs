#!/usr/bin/env node
import { readFileSync } from "fs"
import { resolve, dirname } from "path"
import { fileURLToPath } from "url"
import pkg from "pg"

const { Pool } = pkg
const __dirname = dirname(fileURLToPath(import.meta.url))

function loadEnv() {
  const envPath = resolve(__dirname, "../.env.local")
  const content = readFileSync(envPath, "utf-8")
  return Object.fromEntries(
    content.split("\n")
      .filter(l => l && !l.startsWith("#") && l.includes("="))
      .map(l => {
        const idx = l.indexOf("=")
        return [l.slice(0, idx).trim(), l.slice(idx + 1).trim().replace(/^['"]|['"]$/g, "")]
      })
  )
}

const env = loadEnv()
const DIRECT_URL = env.DIRECT_URL || env.DATABASE_URL

if (!DIRECT_URL) {
  console.error("❌ Missing DIRECT_URL / DATABASE_URL in .env.local")
  process.exit(1)
}

const pool = new Pool({
  connectionString: DIRECT_URL,
  ssl: { rejectUnauthorized: false },
})

async function run() {
  console.log("🚀 Creating 'deals' table in Supabase PostgreSQL...")
  const client = await pool.connect()

  const ddl = `
    CREATE TABLE IF NOT EXISTS public.deals (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      title TEXT NOT NULL,
      client_id UUID REFERENCES public.clients(id) ON DELETE SET NULL,
      client_name TEXT,
      contact_person TEXT,
      email TEXT,
      phone TEXT,
      deal_stage TEXT NOT NULL DEFAULT 'INTAKE',
      service_type TEXT NOT NULL DEFAULT 'WEBSITE_DESIGN',
      target_value NUMERIC(12,2) DEFAULT 0,
      currency TEXT DEFAULT 'INR',
      icp_score INTEGER DEFAULT 85,
      lead_status TEXT DEFAULT 'HOT',
      template_id TEXT DEFAULT 'tpl-web-master',
      brief_id UUID,
      contract_id UUID,
      contract_number TEXT,
      signing_token TEXT,
      brief_data JSONB DEFAULT '{}'::jsonb,
      scope_stages JSONB DEFAULT '[]'::jsonb,
      sow_markdown TEXT,
      sop_markdown TEXT,
      vault_documents JSONB DEFAULT '[]'::jsonb,
      project_id UUID REFERENCES public.projects(id) ON DELETE SET NULL,
      created_at TIMESTAMPTZ DEFAULT NOW(),
      updated_at TIMESTAMPTZ DEFAULT NOW()
    );

    ALTER TABLE public.deals ENABLE ROW LEVEL SECURITY;

    DO $$ BEGIN
      IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='deals' AND policyname='deals_pm_all') THEN
        CREATE POLICY deals_pm_all ON public.deals FOR ALL TO authenticated
          USING (EXISTS (SELECT 1 FROM public.users u WHERE u.supabase_id = auth.uid()::text AND u.role IN ('DIRECTOR', 'PM')))
          WITH CHECK (EXISTS (SELECT 1 FROM public.users u WHERE u.supabase_id = auth.uid()::text AND u.role IN ('DIRECTOR', 'PM')));
      END IF;
    END $$;

    CREATE INDEX IF NOT EXISTS idx_deals_client_id ON public.deals(client_id);
    CREATE INDEX IF NOT EXISTS idx_deals_project_id ON public.deals(project_id);
    CREATE INDEX IF NOT EXISTS idx_deals_stage ON public.deals(deal_stage);
  `

  try {
    await client.query(ddl)
    console.log("✅ 'deals' table and indexes created successfully!")
  } catch (err) {
    console.error("❌ Migration error:", err.message)
  } finally {
    client.release()
    await pool.end()
  }
}

run().catch(console.error)
