import test from "node:test"
import assert from "node:assert/strict"
import {
  generateClientCredentials,
  verifyClientCredentials,
  createPortalSessionToken,
  verifyPortalSessionToken,
} from "../src/lib/client_portal_security"
import {
  uuidSchema,
  createShareTokenSchema,
  createTeamMemberSchema,
  createInvoiceSchema,
  httpUrlSchema,
} from "../src/lib/validators"
import { calculateStage, calculateWaterfall } from "../src/lib/pricing"
import { checkRateLimit, getClientIp } from "../src/lib/rate_limit"

test("client portal credentials verify exact match and reject tampering", () => {
  process.env.CLIENT_PORTAL_SECRET = "unit-test-portal-secret-key-12345"
  const creds = generateClientCredentials("p-01", "c-01")
  assert.equal(creds.clientId, "DEMONK-CLI-C01")
  assert.match(creds.accessCode, /^MONK-[0-9A-F]{4}-[0-9A-F]{4}$/)

  assert.equal(verifyClientCredentials("p-01", creds.clientId, creds.accessCode, "c-01"), true)
  assert.equal(verifyClientCredentials("p-01", "C01", creds.accessCode.replace(/-/g, ""), "c-01"), true)
  assert.equal(verifyClientCredentials("p-01", creds.clientId, "MONK-0000-0000", "c-01"), false)
  assert.equal(verifyClientCredentials("p-02", creds.clientId, creds.accessCode, "c-01"), false)
  assert.equal(verifyClientCredentials("p-01", "DEMONK-CLI-C01-EXTRA", creds.accessCode, "c-01"), false)
})

test("portal session token verifies token binding and rejects expired or tampered cookies", () => {
  process.env.CLIENT_PORTAL_SECRET = "unit-test-portal-secret-key-12345"
  const cookie = createPortalSessionToken("share-token-abc", "p-01", 60_000)

  const verified = verifyPortalSessionToken(cookie, "share-token-abc")
  assert.ok(verified)
  assert.equal(verified.projectId, "p-01")

  assert.equal(verifyPortalSessionToken(cookie, "other-token"), null)
  assert.equal(verifyPortalSessionToken(`${cookie}x`, "share-token-abc"), null)

  const expired = createPortalSessionToken("share-token-abc", "p-01", -1_000)
  assert.equal(verifyPortalSessionToken(expired, "share-token-abc"), null)
})

test("uuidSchema accepts UUIDs and seeded TEXT IDs while rejecting injection characters", () => {
  assert.equal(uuidSchema.safeParse("550e8400-e29b-41d4-a716-446655440000").success, true)
  assert.equal(uuidSchema.safeParse("c-01").success, true)
  assert.equal(uuidSchema.safeParse("project_alpha-2").success, true)

  for (const bad of ["", "id,role.eq.DIRECTOR", "a b", "../etc/passwd", "x' OR '1'='1", "a.b", "a".repeat(129)]) {
    assert.equal(uuidSchema.safeParse(bad).success, false, `should reject: ${bad}`)
  }
})

test("Zod schemas enforce URL protocol, password length, and positive amounts", () => {
  assert.equal(httpUrlSchema.safeParse("https://example.com/file.pdf").success, true)
  assert.equal(httpUrlSchema.safeParse("http://localhost:3000").success, true)
  assert.equal(httpUrlSchema.safeParse("javascript:alert(1)").success, false)
  assert.equal(httpUrlSchema.safeParse("data:text/html,hi").success, false)

  assert.equal(createShareTokenSchema.safeParse({ projectId: "p-01", showFinancials: false }).success, true)
  assert.equal(
    createTeamMemberSchema.safeParse({ name: "Test", email: "test@example.com", password: "short" }).success,
    false
  )
  assert.equal(
    createTeamMemberSchema.safeParse({ name: "Test", email: "test@example.com", password: "long-secure-password-1" }).success,
    true
  )
  assert.equal(
    createInvoiceSchema.safeParse({ projectId: "p-01", milestoneName: "Deposit", amount: -100 }).success,
    false
  )
})

test("pricing waterfall matches reference calculation", () => {
  const stage = calculateStage({
    stageName: "Discovery",
    roleName: "Senior Designer",
    hrsPerPerson: 90.6,
    numPeople: 1,
    hourlyRate: 1000,
  })
  const w = calculateWaterfall([stage], 40, 10, 20)
  assert.equal(Math.round(w.directLabourCost), 90600)
  assert.equal(Math.round(w.profitMarginAmount), 36240)
  assert.equal(Math.round(w.projectBaseCost), 126840)
  assert.equal(Math.round(w.commissionAmount), 12684)
  assert.equal(Math.round(w.floorPrice), 139524)
  assert.ok(Math.abs(w.quotedPrice - 167428.8) < 0.01)
})

test("rate limiter enforces sliding window and parses forwarded client IP", () => {
  const key = `test-key-${Date.now()}`
  assert.equal(checkRateLimit(key, 2, 10_000).allowed, true)
  assert.equal(checkRateLimit(key, 2, 10_000).allowed, true)
  const blocked = checkRateLimit(key, 2, 10_000)
  assert.equal(blocked.allowed, false)
  if (!blocked.allowed) {
    assert.ok(blocked.retryAfterSec >= 1)
  }

  const req = new Request("https://example.com", {
    headers: { "x-forwarded-for": "203.0.113.10, 10.0.0.1" },
  })
  assert.equal(getClientIp(req), "203.0.113.10")
})
