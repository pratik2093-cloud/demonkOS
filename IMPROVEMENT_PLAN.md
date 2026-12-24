# deMONK Studio OS — Improvement Plan

> Created: 2026-12-24  
> Branch: `fix/security-audit-hardening` (PR #1)  
> Scope: Post-security-audit reliability, correctness, DX, persistence, code quality, and production readiness backlog.

Status legend: `[ ]` Pending · `[~]` In Progress · `[x]` Done · `[!]` Requires Manual Owner Action

---

## Baseline Metrics (Measured 2026-12-24)

| Metric | Current Value |
| --- | --- |
| TypeScript (`npx tsc --noEmit`) | `0` errors |
| Production build (`next build`, Next.js `16.5.3`) | Passing (`54/54` static pages) |
| ESLint (`npm run lint`) | `269` errors, `433` warnings across `138` files |
| Top ESLint rules | `425` `no-unused-vars`, `223` `no-explicit-any`, `21` `set-state-in-effect`, `12` `no-unescaped-entities`, `9` `prefer-const` |
| App Router boundaries (`error.tsx`, `loading.tsx`, `not-found.tsx`, `global-error.tsx`) | `0` |
| Automated unit/integration test runner & CI (`.github/workflows/`) | None |
| Standalone QA/seed/debug scripts inside `src/lib/` | `~25` files |
| Native browser `alert()` / `confirm()` calls in app UI | `8` files |
| In-memory stores (non-persistent on serverless) | `4` (`deals_store`, `operations_store`, `resources_store`, `vault_store`) |
| Monolithic UI components (>800 lines) | `8` files (largest: `1,269` lines) |
| `npm audit --omit=dev` | `0` critical, `5` high (all transitive inside `prisma@6.19.3` / `@prisma/config`) |

---

## P0 — Immediate Reliability & Correctness Fixes

- [x] **1. Fix broken PWA manifest path (`404`)**
  - **Where:** `src/app/layout.tsx` line 15 (`manifest: "/manifest.json"`).
  - **Why:** `public/manifest.json` does not exist; Next.js generates `/manifest.webmanifest` from `src/app/manifest.ts` (and `vercel.json` sets headers for `/manifest.webmanifest`).
  - **Done when:** Metadata points to `"/manifest.webmanifest"` and build succeeds.

- [x] **2. Add App Router error, loading, and not-found boundaries**
  - **Where:** `src/app/global-error.tsx`, `src/app/not-found.tsx`, `src/app/dashboard/error.tsx`, `src/app/dashboard/loading.tsx`, `src/app/share/error.tsx`.
  - **Why:** Uncaught render or data errors currently show Next.js's bare default fallback instead of a branded recovery screen with retry/navigation actions.
  - **Done when:** All 5 boundary files are implemented, styled to match the app's dark theme, and pass `tsc` + `next build`.

- [x] **3. Wire `sonner` `<Toaster />` and replace native `alert()` / `confirm()` dialogs**
  - **Where:** Mount `<Toaster />` in `src/app/layout.tsx`; add a reusable confirmation dialog component (`src/components/ui/confirm-dialog.tsx` built on existing Radix `dialog.tsx`); replace native calls in:
    - `src/components/vault/LegalClauseCms.tsx:98`
    - `src/components/timelog/TimelogTableClient.tsx:102`
    - `src/components/contracts/ContractManagerClient.tsx:117`
    - `src/components/templates/TemplateManagerClient.tsx:85` (`alert`)
    - `src/components/assets/AssetLibraryClient.tsx:88`
    - `src/components/tasks/TaskDetailDrawer.tsx:414`
    - `src/components/procurement/PurchaseOrderClient.tsx:109`
    - `src/components/expenses/ExpenseTrackerClient.tsx:140`
    - *(Note: `InstallPwaPrompt.tsx:52` uses `deferredPrompt.prompt()`, which is the standard PWA API and should stay as-is.)*
  - **Done when:** Zero `alert()`/`confirm()` calls remain in `src/components/`, and delete/validation feedback uses styled Radix dialogs and `sonner` toasts.

- [x] **4. Resolve schema-vs-code drift (`tasks.status`, `tasks.actual_hours`/`logged_hours`, `invoices.status`)**
  - **Evidence:**
    - `tasks.status`: Prisma enum uses `NOT_STARTED`, while `20260815_complete_production_setup.sql` defaults to `'TODO'` and `20` files (`46` hits) query/write `'TODO'`.
    - `tasks.actual_hours` vs `logged_hours`: SQL creates `actual_hours` (`14` files / `30` hits), while Prisma maps `loggedHours` to `logged_hours` (`project_intelligence.ts`, `ProjectActivityTimeline.tsx`). *(Note: `timelogs.hours_logged` is consistent in both Prisma and SQL.)*
    - `invoices.status`: Prisma enum uses `INVOICE_SENT`, SQL defaults to `'NOT_INVOICED'`, while `12` files (`14` hits) check/write `'SENT'`.
  - **Done when:** One canonical naming convention is chosen across `prisma/schema.prisma`, SQL migrations, and `src/` queries (plus a backward-compatible SQL note if live data already uses legacy strings).

---

## P1 — Testing, CI & Architecture Foundation

- [x] **5. Add GitHub Actions CI workflow**
  - **Where:** `.github/workflows/ci.yml`.
  - **Why:** Prevents regressions in TypeScript, lint, tests, and production builds on PRs and pushes to `main`.
  - **Done when:** Workflow runs `npm ci`, `npx prisma generate`, `npx tsc --noEmit`, unit tests, and `next build` (with non-secret placeholder Supabase env vars).

- [x] **6. Add automated unit tests for core security & pricing utilities**
  - **Where:** `tests/` using Node 22 built-in `node:test` + `node:assert/strict` (no new dependencies) + `"test"` script in `package.json`.
  - **Targets:** `src/lib/auth.ts` (`getSafeRedirectPath`, `isUuid`, `isSafeToken`, `isSafeHttpUrl`), `src/lib/validators.ts`, `src/lib/client_portal_security.ts`, `src/lib/rate_limit.ts`, `src/lib/pricing.ts`.
  - **Done when:** `npm test` runs cleanly and passes in CI.

- [x] **7. Move ad-hoc QA, seed, and inspection scripts out of `src/lib/`**
  - **Where:** `src/lib/test_*.ts`, `src/lib/seed_*.ts`, `src/lib/check_*.ts`, `src/lib/*_qa.ts`, `src/lib/introspect_schema.ts`, `src/lib/deep_integration_test.ts`, `src/lib/deployment_smoke_audit.ts`, `src/lib/reset_and_seed_production_database.ts`, `src/lib/templates_test.ts`.
  - **Why:** Keeps `src/lib/` strictly for runtime application modules and cuts lint noise dramatically (`console.log` alone has `425` hits, mostly in these scripts).
  - **Done when:** Scripts live under `scripts/` (with `package.json` `"seed"` path updated), no app route imports them, and `tsc` + `next build` pass.

- [ ] **8. Migrate in-memory stores to persistent Supabase tables**
  - **Where:**
    - `src/lib/deals_store.ts` (`17` imports)
    - `src/lib/operations_store.ts` (`14` imports)
    - `src/lib/resources_store.ts` (contractors/allocations)
    - `src/lib/vault_store.ts` (legal clauses)
  - **Why:** In-memory arrays reset on every Vercel serverless cold start and differ across concurrent instances.
  - **Done when:** SQL migration creates persistent RLS-protected tables and API routes read/write Supabase instead of module-level arrays.

---

## P2 — Code Quality, Maintainability & Dependencies

- [~] **9. Fix ESLint errors (269 → 206; 45/45 non-`any` errors fixed)**
  - **Completed:** Fixed all `react-hooks/set-state-in-effect` (`21`), `react/no-unescaped-entities` (`12`), `prefer-const` (`9`), `react-hooks/purity` (`1`), `react-hooks/immutability` (`1`), and `react-hooks/preserve-manual-memoization` (`1`) errors in `src/`.
  - **Remaining:** `206` `@typescript-eslint/no-explicit-any` errors (tracked together with Task 10).
  - **Done when:** `npm run lint` exits `0` with zero errors.

- [ ] **10. Remove unused imports/variables & tighten `any` types**
  - **Breakdown:** `425` `@typescript-eslint/no-unused-vars` warnings and `223` `@typescript-eslint/no-explicit-any` warnings across `77` files (heaviest: `project_intelligence.ts`, `ProjectDetailMasterClient.tsx`, `work/page.tsx`, `TaskDetailDrawer.tsx`).
  - **Done when:** Production `src/` files have clean shared domain types and minimal lint warnings.

- [ ] **11. Decompose monolithic client components (>800 lines)**
  - **Targets:**
    - `src/components/share/ClientPortalWorkspaceClient.tsx` (`1,269` lines)
    - `src/components/attendance/TeamHubClient.tsx` (`1,110` lines)
    - `src/components/projects/ProjectDetailMasterClient.tsx` (`1,036` lines)
    - `src/components/work/WorkHubClient.tsx` (`936` lines)
    - `src/components/tasks/TaskDetailDrawer.tsx` (`913` lines)
    - `src/components/tasks/TaskTreeClient.tsx` (`859` lines)
    - `src/components/resources/SkillMatrixView.tsx` (`853` lines)
    - `src/components/projects/ProjectEditor.tsx` (`813` lines)
  - **Done when:** Major tabs/modals/sections are extracted into focused sub-components with no behavioral regressions.

- [ ] **12. Plan Prisma 6 → 7 upgrade to clear remaining `npm audit` advisories**
  - **Current:** `5` high transitive advisories in `prisma@6.19.3` → `@prisma/config` (`deepmerge-ts`, `effect`, `es-toolkit`), unused in Next.js runtime routes.
  - **Done when:** Upgrade tested on a dedicated branch with `prisma generate`, migrations, and seed script verified.

---

## P3 — Manual Owner / Production Operations

- [!] **13. Set `CLIENT_PORTAL_SECRET` in Vercel** (cryptographically random, ≥16 chars) across Production & Preview environments.
- [!] **14. Apply `prisma/migrations/20261222_security_hardening_rls.sql` on live Supabase** and verify policies against each role (`DIRECTOR`, `PM`, `DESIGNER`, `ENGINEER`).
- [!] **15. Rotate previously exposed Supabase `service_role` key & DB password** and scrub old commits from Git history (`git filter-repo` per `DEPLOYMENT.md`).
- [!] **16. Smoke-test PR #1 Vercel preview** (auth login/redirect, client portal credentials & session, contract signing, invoices/deals/expenses RBAC, browser console CSP check).
