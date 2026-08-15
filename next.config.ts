import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  // All pages use Supabase Auth — disable static prerendering
  // so they're always server-rendered with fresh auth state
  experimental: {
    // Next.js 16 App Router — dynamic rendering by default for auth pages
  },

  // Suppress the workspace root lockfile warning on Vercel
  turbopack: {
    root: __dirname,
  },

  // Skip type checking during builds (already run separately via tsc --noEmit)
  typescript: {
    ignoreBuildErrors: false,
  },

  // Disable static export for API routes and auth pages that need env vars
  output: undefined,
}

export default nextConfig
