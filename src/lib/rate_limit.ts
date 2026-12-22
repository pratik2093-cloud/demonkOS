import { NextResponse } from "next/server"

interface Bucket {
  timestamps: number[]
}

const buckets = new Map<string, Bucket>()
const MAX_BUCKETS = 10_000

/**
 * Lightweight in-memory sliding-window rate limiter.
 *
 * NOTE: On multi-instance / serverless deployments (e.g. Vercel), this protects
 * each warm isolate against bursts and credential stuffing. Pair with Vercel
 * Firewall or a distributed store (e.g. Upstash Redis) for strict global limits.
 */
export function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number
): { allowed: true } | { allowed: false; retryAfterSec: number } {
  const now = Date.now()
  const windowStart = now - windowMs

  // Bound map size to prevent unbounded memory growth under unique-IP floods
  if (buckets.size > MAX_BUCKETS) {
    for (const [k, b] of buckets) {
      const fresh = b.timestamps.filter(ts => ts > windowStart)
      if (fresh.length === 0) buckets.delete(k)
      else b.timestamps = fresh
    }
    if (buckets.size > MAX_BUCKETS) {
      buckets.clear()
    }
  }

  const bucket = buckets.get(key) ?? { timestamps: [] }
  bucket.timestamps = bucket.timestamps.filter(ts => ts > windowStart)

  if (bucket.timestamps.length >= limit) {
    const oldest = bucket.timestamps[0]
    const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000))
    buckets.set(key, bucket)
    return { allowed: false, retryAfterSec }
  }

  bucket.timestamps.push(now)
  buckets.set(key, bucket)
  return { allowed: true }
}

export function getClientIp(req: Request): string {
  const xff = req.headers.get("x-forwarded-for")
  if (xff) return xff.split(",")[0].trim().slice(0, 64) || "unknown"
  const realIp = req.headers.get("x-real-ip")
  if (realIp) return realIp.trim().slice(0, 64) || "unknown"
  return "unknown"
}

export function rateLimitResponse(retryAfterSec: number): NextResponse {
  return NextResponse.json(
    { error: "Too many requests. Please try again later." },
    {
      status: 429,
      headers: { "Retry-After": String(retryAfterSec) },
    }
  )
}
