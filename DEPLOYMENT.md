# 🚀 Deploying deMONK Studio OS to Vercel

deMONK Studio OS is built with **Next.js 16 (App Router)** and is fully optimized for 1-click deployment to [Vercel](https://vercel.com).

---

## 📋 Required Environment Variables

When deploying on Vercel, navigate to **Project Settings > Environment Variables** and add the following 3 keys:

| Variable Name | Description | Example / Value |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase Project URL | `https://<your-project-ref>.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase Public Anon Key | `<SET_IN_VERCEL_ENV>` |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase Admin Service Role Key | `<SET_IN_VERCEL_ENV>` |
| `NEXT_PUBLIC_APP_URL` | Your production Vercel URL | `https://your-studio-os.vercel.app` (or custom domain) |

*(Optional for direct Prisma pooling):*
- `DATABASE_URL`: `postgresql://postgres.<your-project-ref>:<your-db-password>@aws-0-ap-northeast-1.pooler.supabase.com:6543/postgres?pgbouncer=true`
- `DIRECT_URL`: `postgresql://postgres.<your-project-ref>:<your-db-password>@aws-0-ap-northeast-1.pooler.supabase.com:5432/postgres`

---

## 🛠️ Deployment Method 1: Git Integration via Vercel Dashboard (Recommended)

1. Push your repository to **GitHub**, **GitLab**, or **Bitbucket**:
   ```bash
   git add .
   git commit -m "feat: deMONK Studio OS production release"
   git push origin main
   ```
2. Log in to [https://vercel.com/new](https://vercel.com/new).
3. Click **Import Repository** and select your `studio-os` repository.
4. Framework Preset will auto-detect **Next.js**.
5. Set **Root Directory** to `./` (or `studio-os` if in a monorepo).
6. Under **Environment Variables**, paste the 3 Supabase keys listed above.
7. Click **Deploy**! 🚀

---

## ⚡ Deployment Method 2: Vercel CLI

You can also deploy directly from your terminal using Vercel CLI:

```bash
# 1. Install / Run Vercel CLI
npx -y vercel

# 2. Follow prompts:
# ? Set up and deploy "~/antigravity/deMonk OS/studio-os"? [Y/n] y
# ? Which scope do you want to deploy to? (Select your team/personal account)
# ? Link to existing project? [y/N] n
# ? What’s your project’s name? demonk-studio-os
# ? In which directory is your code located? ./

# 3. Add Production Environment Variables:
npx vercel env add NEXT_PUBLIC_SUPABASE_URL production
npx vercel env add NEXT_PUBLIC_SUPABASE_ANON_KEY production
npx vercel env add SUPABASE_SERVICE_ROLE_KEY production

# 4. Deploy to Production:
npx vercel --prod
```

---

## 🔒 Supabase Authentication Redirect URLs

In your [Supabase Dashboard](https://supabase.com/dashboard/project/<your-project-ref>/auth/url-configuration):
1. Navigate to **Authentication > URL Configuration**.
2. Set **Site URL** to: `https://your-studio-os.vercel.app` (or your custom domain).
3. Add **Redirect URLs**:
   - `https://your-studio-os.vercel.app/**`
   - `https://your-studio-os.vercel.app/auth/callback`

---

## Security Hardening Post-Merge Runbook

Complete these manual steps once after merging PR #1:

1. **Rotate previously committed credentials (CRITICAL):**
   - Rotate `SUPABASE_SERVICE_ROLE_KEY` (and `NEXT_PUBLIC_SUPABASE_ANON_KEY` if desired) in **Supabase Dashboard → Project Settings → API**.
   - Reset the PostgreSQL database password in **Supabase Dashboard → Project Settings → Database**.
   - Update rotated values in Vercel Environment Variables and local `.env.local`, then redeploy.
   - Reset passwords for any accounts originally provisioned with the legacy hardcoded script passwords.

2. **Scrub old secrets from Git history (if repo is shared or public):**
   - Historical commits still contain old JWTs removed from `HEAD`. Use `git filter-repo` to purge them and coordinate a force-push + re-clone across collaborators.

3. **Apply the hardened RLS migration:**
   - Execute `prisma/migrations/20261222_security_hardening_rls.sql` in **Supabase Dashboard → SQL Editor**.
   - Verify no `TO anon` or `USING (true)` policies remain on sensitive tables:
     ```sql
     SELECT tablename, policyname, roles, qual
     FROM pg_policies
     WHERE schemaname = 'public'
     ORDER BY tablename, policyname;
     ```

4. **Set `CLIENT_PORTAL_SECRET`:**
   - Generate a 32-byte secret: `openssl rand -hex 32`
   - Add `CLIENT_PORTAL_SECRET` to Vercel Production/Preview environments and `.env.local`.

5. **Recommended production follow-up:**
   - Pair `src/lib/rate_limit.ts` (per-isolate memory limiter) with **Vercel Firewall** or **Upstash Redis** for global rate limits across serverless instances.
   - Plan a separate migration from `prisma@6.19.3` → Prisma 7 (or removal if unused) to clear the remaining 4 transitive CLI advisories in `@prisma/config`.
   - Test production pages with the tightened `Content-Security-Policy` in `vercel.json` (no `'unsafe-eval'`).

