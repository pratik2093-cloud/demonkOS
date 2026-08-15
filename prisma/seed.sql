-- ============================================================
-- deMONK Studio OS — Seed Data
-- Run AFTER prisma/setup.sql in Supabase SQL Editor
-- ============================================================

-- Global Hourly Rates (matched to PRD Section 12)
INSERT INTO "global_rates" ("id", "role_name", "hourly_rate", "sort_order", "created_at", "updated_at") VALUES
  (gen_random_uuid()::text, 'Sales & Marketing',   300, 1, NOW(), NOW()),
  (gen_random_uuid()::text, 'Project Management',  300, 2, NOW(), NOW()),
  (gen_random_uuid()::text, 'Design Lead',          400, 3, NOW(), NOW()),
  (gen_random_uuid()::text, 'Designer (Support)',   350, 4, NOW(), NOW()),
  (gen_random_uuid()::text, 'Engineer/Developer',   300, 5, NOW(), NOW()),
  (gen_random_uuid()::text, 'Content Writer',       250, 6, NOW(), NOW()),
  (gen_random_uuid()::text, 'Photographer',         300, 7, NOW(), NOW()),
  (gen_random_uuid()::text, 'Video Editor',         350, 8, NOW(), NOW())
ON CONFLICT DO NOTHING;

-- Per-Service Rate Card Defaults
INSERT INTO "rate_cards" ("id", "service_type", "role_name", "hourly_rate", "margin_pct", "commission_pct", "negotiation_buffer_pct", "created_at", "updated_at") VALUES
  (gen_random_uuid()::text, 'WEBSITE_DESIGN',    'Design Lead', 400, 40, 10, 20, NOW(), NOW()),
  (gen_random_uuid()::text, 'WEB_APP',            'Design Lead', 400, 45, 10, 20, NOW(), NOW()),
  (gen_random_uuid()::text, 'UI_UX_DESIGN',       'Design Lead', 400, 40, 10, 20, NOW(), NOW()),
  (gen_random_uuid()::text, 'BRAND_IDENTITY',     'Design Lead', 400, 40, 10, 20, NOW(), NOW()),
  (gen_random_uuid()::text, 'COLLATERALS',        'Design Lead', 400, 30, 10, 20, NOW(), NOW()),
  (gen_random_uuid()::text, 'INDUSTRIAL_DESIGN',  'Design Lead', 400, 40, 10, 20, NOW(), NOW())
ON CONFLICT DO NOTHING;

-- ============================================================
-- Admin User: pratik.2093@gmail.com
-- NOTE: You must create this user in Supabase Auth first,
-- then this SQL links them to the users table as DIRECTOR.
-- Replace 'SUPABASE_AUTH_UUID_HERE' with the actual UUID
-- from: Supabase Dashboard → Authentication → Users
-- ============================================================

-- Step 1: Get the UUID from Supabase Auth after creating the user there
-- Step 2: Run this insert (replace the UUID below):

-- INSERT INTO "users" ("id", "supabase_id", "email", "name", "role", "is_active", "created_at", "updated_at")
-- VALUES (
--   gen_random_uuid()::text,
--   'PASTE-SUPABASE-AUTH-UUID-HERE',
--   'pratik.2093@gmail.com',
--   'Pratik',
--   'DIRECTOR',
--   true,
--   NOW(),
--   NOW()
-- );
