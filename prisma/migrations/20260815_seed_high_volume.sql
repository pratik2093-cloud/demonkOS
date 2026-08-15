-- ============================================================================
-- deMONK Studio OS — High-Volume Realistic Pipeline & Operations Seed Data
-- Run this script in Supabase SQL Editor.
-- ============================================================================

-- ── 0. GUARANTEE EXTENDED COLUMNS EXIST ────────────────────────────────────
ALTER TABLE IF EXISTS projects
  ADD COLUMN IF NOT EXISTS project_type TEXT DEFAULT 'PROJECT',
  ADD COLUMN IF NOT EXISTS currency TEXT DEFAULT 'INR',
  ADD COLUMN IF NOT EXISTS exchange_rate NUMERIC(10,4) DEFAULT 1.0,
  ADD COLUMN IF NOT EXISTS is_locked BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS gst_rate NUMERIC(5,2) DEFAULT 18.0,
  ADD COLUMN IF NOT EXISTS spawned_from_template_id TEXT,
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW(),
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

ALTER TABLE IF EXISTS project_stages
  ADD COLUMN IF NOT EXISTS progress NUMERIC(5,2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS start_date DATE,
  ADD COLUMN IF NOT EXISTS end_date DATE,
  ADD COLUMN IF NOT EXISTS template_eligible BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS hours_reduction_pct NUMERIC(5,2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW(),
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

ALTER TABLE IF EXISTS clients
  ADD COLUMN IF NOT EXISTS ltv NUMERIC(12,2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS health_score INT DEFAULT 100,
  ADD COLUMN IF NOT EXISTS last_contact TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS follow_up_date TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS notes TEXT,
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW(),
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

ALTER TABLE IF EXISTS tasks
  ADD COLUMN IF NOT EXISTS priority TEXT DEFAULT 'P2',
  ADD COLUMN IF NOT EXISTS estimated_hours NUMERIC(8,2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS actual_hours NUMERIC(8,2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS due_date DATE,
  ADD COLUMN IF NOT EXISTS sort_order INT DEFAULT 0,
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW(),
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

ALTER TABLE IF EXISTS invoices
  ADD COLUMN IF NOT EXISTS milestone_name TEXT,
  ADD COLUMN IF NOT EXISTS gst_rate NUMERIC(5,2) DEFAULT 18.0,
  ADD COLUMN IF NOT EXISTS cgst_amount NUMERIC(12,2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS sgst_amount NUMERIC(12,2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS igst_amount NUMERIC(12,2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS total_amount NUMERIC(12,2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS due_date DATE,
  ADD COLUMN IF NOT EXISTS paid_date DATE,
  ADD COLUMN IF NOT EXISTS notes TEXT,
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW(),
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

-- ── 1. SEED CLIENTS (Domestic & Global) ──────────────────────────────────
INSERT INTO clients (
  id, name, contact_person, email, phone, location, industry, relationship_stage, health_score, gst_number, notes, created_at, updated_at
)
VALUES
  ('c-01', 'Moksha Organics', 'Ananya Deshmukh', 'ananya@mokshaorganics.in', '+91 98230 11223', 'Mumbai, Maharashtra', 'D2C Skincare & Wellness', 'ACTIVE', 94, '27AABCU9603R1ZM', 'Premium ayurvedic cosmetic line', NOW() - INTERVAL '60 days', NOW()),
  ('c-02', 'PayStream Finance Inc.', 'Marcus Vance', 'marcus.vance@paystream.io', '+1 415 890 2311', 'San Francisco, USA', 'Fintech & SaaS', 'ACTIVE', 98, NULL, 'US Delaware C-Corp B2B treasury platform', NOW() - INTERVAL '90 days', NOW()),
  ('c-03', 'Vayu Robotics', 'Dr. Siddharth Joshi', 'sid@vayurobotics.tech', '+91 94220 55432', 'Pune, Maharashtra', 'Robotics & CleanTech', 'ACTIVE', 88, '27AAICV4521Q1Z8', 'Hardware IoT environmental sensors', NOW() - INTERVAL '45 days', NOW()),
  ('c-04', 'Vyom Aerospace', 'Capt. Vikram Nair', 'vikram@vyomaero.com', '+91 80234 99881', 'Bengaluru, Karnataka', 'Aerospace & Defence', 'PROSPECT', 82, '29AADCV1234F1Z1', 'Satellite ground station telemetry systems', NOW() - INTERVAL '20 days', NOW()),
  ('c-05', 'Zenith Coffee Co.', 'Kabir Mehta', 'kabir@zenithcoffee.in', '+91 98111 44332', 'New Delhi, Delhi', 'Food & Beverage', 'ACTIVE', 96, '07AACFZ5566G1Z9', 'Specialty single-origin roastery brand', NOW() - INTERVAL '120 days', NOW()),
  ('c-06', 'HealthSync Care', 'Dr. Elena Rostova', 'elena@healthsync.de', '+49 30 9988 7766', 'Berlin, Germany', 'Digital Health', 'ACTIVE', 91, NULL, 'EU GDPR compliant telemedicine platform', NOW() - INTERVAL '80 days', NOW()),
  ('c-07', 'Aura Smart Helmets', 'Rohan Singhania', 'rohan@auragear.in', '+91 97654 32100', 'Pune, Maharashtra', 'Automotive & Wearables', 'PROSPECT', 75, '27AABCA7788P1Z2', 'Smart HUD connected motorcycle helmet', NOW() - INTERVAL '15 days', NOW()),
  ('c-08', 'Kavach Cyber Security', 'Farhan Merchant', 'farhan@kavachsec.com', '+91 99200 88776', 'Hyderabad, Telangana', 'Enterprise Security', 'RETAINED', 99, '36AABCK9900L1Z3', 'Monthly continuous UI/UX & Brand retainer', NOW() - INTERVAL '150 days', NOW()),
  ('c-09', 'Nexus Global Logistics', 'Tariq Al-Mansoor', 'tariq@nexusfreight.ae', '+971 4 332 1100', 'Dubai, UAE', 'Supply Chain', 'ACTIVE', 89, NULL, 'Middle East cross-border freight dispatcher', NOW() - INTERVAL '30 days', NOW()),
  ('c-10', 'Lumina Lighting Studio', 'Sophie Laurent', 'sophie@lumina-paris.fr', '+33 1 42 68 55 00', 'Paris, France', 'Architectural Products', 'ACTIVE', 92, NULL, 'Luxury minimalist luminaire collection', NOW() - INTERVAL '25 days', NOW())
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  relationship_stage = EXCLUDED.relationship_stage,
  health_score = EXCLUDED.health_score,
  updated_at = NOW();

-- ── 2. SEED PROJECTS (Brand, UI/UX, Industrial, Retainers) ───────────────
INSERT INTO projects (
  id, name, client_id, service_type, project_type, status, health, quoted_price, floor_price,
  direct_labour_cost, profit_margin_pct, profit_margin_amount, commission_pct, commission_amount,
  negotiation_buffer_pct, currency, created_at, updated_at
)
VALUES
  -- 1. Brand Identity (Moksha)
  ('p-01', 'Moksha Organics Brand & Packaging Suite', 'c-01', 'BRAND_IDENTITY', 'PROJECT', 'DESIGN', 'GREEN', 485000, 395000, 260000, 25, 65000, 5, 16250, 10, 'INR', NOW() - INTERVAL '20 days', NOW()),
  
  -- 2. Digital UI/UX (PayStream)
  ('p-02', 'PayStream B2B Treasury Dashboard & Design System', 'c-02', 'UI_UX_DESIGN', 'PROJECT', 'DESIGN', 'GREEN', 1250000, 980000, 680000, 30, 204000, 5, 44200, 10, 'USD', NOW() - INTERVAL '35 days', NOW()),
  
  -- 3. Industrial Hardware Design (Vayu)
  ('p-03', 'Vayu Air Quality IoT Monitor Enclosure & Prototyping', 'c-03', 'INDUSTRIAL_DESIGN', 'PROJECT', 'CONCEPT', 'YELLOW', 720000, 580000, 410000, 25, 102500, 5, 25625, 10, 'INR', NOW() - INTERVAL '28 days', NOW()),
  
  -- 4. Aerospace Rebrand (Vyom)
  ('p-04', 'Vyom Aerospace Corporate Visual Identity', 'c-04', 'BRAND_IDENTITY', 'PROJECT', 'LEAD', 'GREEN', 650000, 520000, 360000, 25, 90000, 5, 22500, 10, 'INR', NOW() - INTERVAL '10 days', NOW()),
  
  -- 5. Coffee Packaging (Zenith)
  ('p-05', 'Zenith Coffee Retail Packaging & Dielines (8 SKUs)', 'c-05', 'BRAND_IDENTITY', 'PROJECT', 'DELIVERED', 'GREEN', 320000, 260000, 180000, 25, 45000, 5, 11250, 10, 'INR', NOW() - INTERVAL '50 days', NOW()),
  
  -- 6. Telemedicine App (HealthSync)
  ('p-06', 'HealthSync Patient & Doctor Telehealth iOS/Android App', 'c-06', 'UI_UX_DESIGN', 'PROJECT', 'DESIGN', 'GREEN', 1450000, 1150000, 800000, 28, 224000, 5, 51200, 10, 'EUR', NOW() - INTERVAL '40 days', NOW()),
  
  -- 7. Smart Helmet (Aura)
  ('p-07', 'Aura Smart HUD Helmet Shell CAD & Tooling DFM', 'c-07', 'INDUSTRIAL_DESIGN', 'PROJECT', 'DISCOVERY', 'YELLOW', 950000, 780000, 540000, 25, 135000, 5, 33750, 10, 'INR', NOW() - INTERVAL '15 days', NOW()),
  
  -- 8. Security Retainer (Kavach)
  ('p-08', 'Kavach Continuous Brand & Design System Retainer', 'c-08', 'UI_UX_DESIGN', 'RETAINER', 'APPROVED', 'GREEN', 180000, 150000, 95000, 30, 28500, 5, 6175, 5, 'INR', NOW() - INTERVAL '90 days', NOW()),
  
  -- 9. Freight Logistics Web App (Nexus)
  ('p-09', 'Nexus Global Freight Logistics Webflow & Portal', 'c-09', 'WEBSITE_DESIGN', 'PROJECT', 'REVIEW', 'GREEN', 580000, 460000, 320000, 25, 80000, 5, 20000, 10, 'AED', NOW() - INTERVAL '25 days', NOW()),
  
  -- 10. Architectural Luminaire (Lumina)
  ('p-10', 'Lumina Minimalist Desk Luminaire & CMF Samples', 'c-10', 'INDUSTRIAL_DESIGN', 'PROJECT', 'DESIGN', 'GREEN', 620000, 500000, 350000, 25, 87500, 5, 21875, 10, 'EUR', NOW() - INTERVAL '18 days', NOW())
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  status = EXCLUDED.status,
  quoted_price = EXCLUDED.quoted_price,
  updated_at = NOW();

-- ── 3. SEED PROJECT STAGES & GANTT TIMELINES ─────────────────────────────
INSERT INTO project_stages (
  id, project_id, stage_name, role_name, hrs_per_person, num_people, total_hours, hourly_rate, stage_cost, sort_order, progress, start_date, end_date, created_at, updated_at
)
VALUES
  -- Moksha Stages
  ('st-01', 'p-01', 'Brand Strategy & Visual Moodboard', 'Director', 15, 1, 15, 2500, 37500, 0, 100, CURRENT_DATE - 18, CURRENT_DATE - 12, NOW() - INTERVAL '20 days', NOW()),
  ('st-02', 'p-01', 'Logo Construction & Typography Suite', 'Designer', 40, 2, 80, 1500, 120000, 1, 100, CURRENT_DATE - 11, CURRENT_DATE - 2, NOW() - INTERVAL '20 days', NOW()),
  ('st-03', 'p-01', 'Packaging Dielines & CMF Swatches (6 Jars)', 'Designer', 45, 1, 45, 1500, 67500, 2, 60, CURRENT_DATE - 1, CURRENT_DATE + 10, NOW() - INTERVAL '20 days', NOW()),
  ('st-04', 'p-01', 'Brand Guidelines & Production Asset Handoff', 'Designer', 25, 1, 25, 1500, 37500, 3, 0, CURRENT_DATE + 11, CURRENT_DATE + 20, NOW() - INTERVAL '20 days', NOW()),

  -- PayStream Stages
  ('st-05', 'p-02', 'Fintech Information Architecture & Wireframes', 'Project Manager', 30, 1, 30, 2000, 60000, 0, 100, CURRENT_DATE - 30, CURRENT_DATE - 18, NOW() - INTERVAL '35 days', NOW()),
  ('st-06', 'p-02', 'Design System (Tokens, Dark/Light Mode)', 'Designer', 60, 2, 120, 1500, 180000, 1, 85, CURRENT_DATE - 17, CURRENT_DATE + 5, NOW() - INTERVAL '35 days', NOW()),
  ('st-07', 'p-02', 'High-Fidelity Dashboard Screens (18 Views)', 'Designer', 80, 2, 160, 1500, 240000, 2, 40, CURRENT_DATE + 6, CURRENT_DATE + 25, NOW() - INTERVAL '35 days', NOW()),
  ('st-08', 'p-02', 'Interactive Prototype & Dev Handoff Specs', 'Engineer', 40, 1, 40, 1800, 72000, 3, 0, CURRENT_DATE + 26, CURRENT_DATE + 35, NOW() - INTERVAL '35 days', NOW()),

  -- Vayu Robotics Stages
  ('st-09', 'p-03', 'Industrial Concept Sketches & Ergonomics', 'Designer', 30, 1, 30, 1800, 54000, 0, 100, CURRENT_DATE - 25, CURRENT_DATE - 15, NOW() - INTERVAL '28 days', NOW()),
  ('st-10', 'p-03', '3D CAD Surface Modeling (SolidWorks)', 'Designer', 50, 1, 50, 1800, 90000, 1, 80, CURRENT_DATE - 14, CURRENT_DATE + 2, NOW() - INTERVAL '28 days', NOW()),
  ('st-11', 'p-03', 'Rapid SLA 3D Prototyping & Fit Check', 'Designer', 35, 1, 35, 1800, 63000, 2, 30, CURRENT_DATE + 3, CURRENT_DATE + 14, NOW() - INTERVAL '28 days', NOW()),
  ('st-12', 'p-03', 'Tooling DFM & Final Production 2D Drawings', 'Engineer', 40, 1, 40, 1800, 72000, 3, 0, CURRENT_DATE + 15, CURRENT_DATE + 28, NOW() - INTERVAL '28 days', NOW())
ON CONFLICT (id) DO UPDATE SET
  stage_name = EXCLUDED.stage_name,
  progress = EXCLUDED.progress,
  updated_at = NOW();

-- ── 4. SEED TASKS & MICRO-HIERARCHY ──────────────────────────────────────
INSERT INTO tasks (
  id, project_id, stage_id, name, description, status, priority, estimated_hours, due_date, created_at, updated_at
)
VALUES
  ('t-01', 'p-01', 'st-02', 'Finalize Primary & Secondary Logomarks', 'Vectorize monogram and wordmark locked in SVG', 'DONE', 'P1', 16, CURRENT_DATE - 5, NOW() - INTERVAL '15 days', NOW()),
  ('t-02', 'p-01', 'st-03', 'CMF Sample Testing: Amber Glass + Gold Foil', 'Verify hot stamping contrast on dark amber jars', 'IN_PROGRESS', 'P2', 20, CURRENT_DATE + 5, NOW() - INTERVAL '10 days', NOW()),
  ('t-03', 'p-02', 'st-06', 'Build Figma Dark Mode Color Tokens & Elevation', 'Semantic color tokens with WCAG AAA contrast', 'DONE', 'P1', 24, CURRENT_DATE - 2, NOW() - INTERVAL '20 days', NOW()),
  ('t-04', 'p-02', 'st-07', 'Design Multi-Currency Treasury Wire Transfer Flow', 'Modal stepper with OTP and fee calculation breakdown', 'IN_PROGRESS', 'P1', 32, CURRENT_DATE + 8, NOW() - INTERVAL '10 days', NOW()),
  ('t-05', 'p-03', 'st-10', 'Wall Thickness & Snap-Fit Clearance Analysis', 'Ensure 2.2mm uniform wall thickness for ABS injection', 'IN_PROGRESS', 'P1', 18, CURRENT_DATE + 2, NOW() - INTERVAL '12 days', NOW()),
  ('t-06', 'p-03', 'st-11', 'Order 3x SLA Prototype Units from ProtoLabs', 'Send STL/STEP files for 50 micron clear resin print', 'NOT_STARTED', 'P2', 8, CURRENT_DATE + 10, NOW() - INTERVAL '5 days', NOW())
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  status = EXCLUDED.status,
  updated_at = NOW();

-- ── 5. SEED INVOICES & MILESTONES ────────────────────────────────────────
INSERT INTO invoices (
  id, project_id, invoice_number, milestone_name, amount, gst_rate, cgst_amount, sgst_amount, igst_amount, total_amount, status, due_date, created_at, updated_at
)
VALUES
  -- Moksha: 40% Advance Paid, 30% Milestone Sent, 30% Final Not Invoiced
  ('inv-01', 'p-01', 'INV-202607-001', '40% Project Kickoff Advance', 194000, 18, 17460, 17460, 0, 228920, 'PAID', CURRENT_DATE - 15, NOW() - INTERVAL '18 days', NOW()),
  ('inv-02', 'p-01', 'INV-202608-002', '30% Packaging & CMF Approval', 145500, 18, 13095, 13095, 0, 171690, 'INVOICE_SENT', CURRENT_DATE + 7, NOW() - INTERVAL '2 days', NOW()),
  ('inv-03', 'p-01', 'INV-202608-003', '30% Final Brand Guidelines Handoff', 145500, 18, 13095, 13095, 0, 171690, 'NOT_INVOICED', CURRENT_DATE + 25, NOW(), NOW()),

  -- PayStream (Export under LUT — 0% GST)
  ('inv-04', 'p-02', 'INV-202607-004', '50% Discovery & Design System', 625000, 0, 0, 0, 0, 625000, 'PAID', CURRENT_DATE - 20, NOW() - INTERVAL '25 days', NOW()),
  ('inv-05', 'p-02', 'INV-202608-005', '50% Dashboard Views & Dev Handoff', 625000, 0, 0, 0, 0, 625000, 'INVOICE_SENT', CURRENT_DATE + 15, NOW() - INTERVAL '3 days', NOW()),

  -- Vayu Robotics (Inter-state IGST 18%)
  ('inv-06', 'p-03', 'INV-202607-006', '50% 3D CAD Modeling Kickoff', 360000, 18, 0, 0, 64800, 424800, 'PAID', CURRENT_DATE - 10, NOW() - INTERVAL '15 days', NOW()),
  ('inv-07', 'p-03', 'INV-202608-007', '50% Prototype Validation & Tooling DFM', 360000, 18, 0, 0, 64800, 424800, 'NOT_INVOICED', CURRENT_DATE + 20, NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  status = EXCLUDED.status,
  amount = EXCLUDED.amount,
  updated_at = NOW();

-- ── 6. SEED VENDOR PURCHASE ORDERS (Industrial & Prototyping) ─────────────
INSERT INTO purchase_orders (
  id, project_id, po_number, vendor_name, vendor_email, description, category, amount, currency, status, delivery_date, created_at, updated_at
)
VALUES
  ('po-01', 'p-03', 'PO-202608-0001', 'ProtoLabs Pune', 'sales@protolabspune.com', '3x SLA 3D printed top & bottom enclosure casing (50 micron white resin)', '3D_PRINT', 28500, 'INR', 'IN_PRODUCTION', CURRENT_DATE + 6, NOW() - INTERVAL '4 days', NOW()),
  ('po-02', 'p-03', 'PO-202608-0002', 'Anodize Tech Bhosari', 'contact@anodizetech.in', 'Sample batch of 5x sandblasted laser-cut aluminum sensor grilles (RAL 9005 black)', 'CNC_FABRICATION', 14200, 'INR', 'ISSUED', CURRENT_DATE + 10, NOW() - INTERVAL '1 days', NOW()),
  ('po-03', 'p-01', 'PO-202608-0003', 'PrintCraft Packaging Mumbai', 'orders@printcraftpack.in', 'Sample foil-stamped carton boxes & cosmetic labels for 6 SKUs', 'PRINT_PROOF', 18500, 'INR', 'DELIVERED', CURRENT_DATE - 2, NOW() - INTERVAL '8 days', NOW())
ON CONFLICT (id) DO UPDATE SET
  status = EXCLUDED.status,
  amount = EXCLUDED.amount,
  updated_at = NOW();

-- ── 7. SEED SOW CONTRACTS & E-SIGNATURES ──────────────────────────────────
INSERT INTO contracts (
  id, project_id, client_id, contract_type, contract_number, title, status, currency, total_contract_value,
  scope_markdown, terms_and_conditions, signing_token, signed_at, created_at, updated_at
)
VALUES
  ('con-01', 'p-01', 'c-01', 'SOW', 'SOW-202607-0001', 'Moksha Organics — Statement of Work (Brand & Packaging)', 'SIGNED', 'INR', 485000,
   'Deliverables: Complete Visual Identity, Brand Manual, 6x Packaging Box Dielines, CMF Specifications, Social Media Templates.',
   'IP Ownership transfers upon 100% invoice settlement. Up to 3 revision cycles included.',
   'token-moksha-sow-signed', NOW() - INTERVAL '19 days', NOW() - INTERVAL '20 days', NOW()),

  ('con-02', 'p-02', 'c-02', 'SOW', 'SOW-202607-0002', 'PayStream Treasury Platform UI/UX Scope Agreement', 'SIGNED', 'USD', 1250000,
   'Deliverables: Figma Design System, 18 Responsive Web Views, Mobile Adaptive layouts, Micro-interaction specs, Developer Tokens.',
   'Governed by Indian Law with exclusive jurisdiction in Pune. Zero-rated export under GST LUT.',
   'token-paystream-sow-signed', NOW() - INTERVAL '34 days', NOW() - INTERVAL '35 days', NOW()),

  ('con-03', 'p-03', 'c-03', 'SOW', 'SOW-202608-0003', 'Vayu Air Quality IoT Enclosure & Tooling SOW', 'SIGNED', 'INR', 720000,
   'Deliverables: Industrial Design Concepts, SolidWorks 3D CAD, 3x Functional SLA Prototypes, CMF Board, Tooling DFM Package.',
   'Vendor prototyping fees billed as pass-through. Tooling files released after final milestone.',
   'token-vayu-sow-signed', NOW() - INTERVAL '27 days', NOW() - INTERVAL '28 days', NOW())
ON CONFLICT (id) DO UPDATE SET
  status = EXCLUDED.status,
  signed_at = EXCLUDED.signed_at,
  updated_at = NOW();

-- ── 8. SEED RETAINER MONTHS (Burn-down Data) ──────────────────────────────
INSERT INTO retainer_months (
  id, project_id, month, hours_allocated, hours_used, rollover_hours, invoiced, notes, created_at, updated_at
)
VALUES
  ('rm-01', 'p-08', '2026-06', 40.0, 38.5, 0.0, true, 'Brand collateral and security icon updates', NOW() - INTERVAL '60 days', NOW()),
  ('rm-02', 'p-08', '2026-07', 40.0, 36.0, 1.5, true, 'SOC-2 Compliance dashboard design support', NOW() - INTERVAL '30 days', NOW()),
  ('rm-03', 'p-08', '2026-08', 40.0, 27.5, 4.0, false, 'Current ongoing monthly design sprint', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  hours_allocated = EXCLUDED.hours_allocated,
  hours_used = EXCLUDED.hours_used,
  updated_at = NOW();

-- ── 9. SEED AUDIT LOGS (Real-time Operations Activity) ─────────────────────
INSERT INTO audit_logs (
  id, user_id, user_email, action, resource_type, resource_id, ip_address, status, details_json, created_at
)
VALUES
  ('al-01', 'usr-dir-01', 'pratik@studiodemonk.com', 'USER_LOGIN', 'AUTH', 'usr-dir-01', '103.21.124.5', 'SUCCESS', '{"method": "password", "device": "MacBook Pro"}', NOW() - INTERVAL '2 hours'),
  ('al-02', 'usr-pm-01', 'pm@studiodemonk.com', 'PROJECT_CREATED', 'PROJECT', 'p-01', '103.21.124.5', 'SUCCESS', '{"name": "Moksha Organics", "price": 485000}', NOW() - INTERVAL '20 days'),
  ('al-03', 'usr-dir-01', 'pratik@studiodemonk.com', 'CONTRACT_SIGNED', 'CONTRACT', 'con-01', '103.21.124.5', 'SUCCESS', '{"signer": "Ananya Deshmukh", "amount": 485000}', NOW() - INTERVAL '19 days'),
  ('al-04', 'usr-pm-01', 'pm@studiodemonk.com', 'INVOICE_GENERATED', 'INVOICE', 'inv-01', '103.21.124.5', 'SUCCESS', '{"invoiceNumber": "INV-202607-001", "total": 228920}', NOW() - INTERVAL '18 days'),
  ('al-05', 'usr-pm-01', 'pm@studiodemonk.com', 'PURCHASE_ORDER_ISSUED', 'PURCHASE_ORDER', 'po-01', '103.21.124.5', 'SUCCESS', '{"vendor": "ProtoLabs Pune", "amount": 28500}', NOW() - INTERVAL '4 days')
ON CONFLICT (id) DO NOTHING;

SELECT 'deMONK Studio OS — High-Volume Realistic Pipeline & Operations Seed Data Successfully Injected!' AS seed_result;
