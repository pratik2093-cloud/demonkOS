import crypto from "crypto"

export const PORTAL_COOKIE_NAME = "demonk_portal_session"

export interface ClientPortalCredentials {
  clientId: string
  accessCode: string
}

const EPHEMERAL_FALLBACK_SECRET = crypto.randomBytes(32).toString("hex")

function getPortalSecret(): string {
  if (process.env.CLIENT_PORTAL_SECRET && process.env.CLIENT_PORTAL_SECRET.length >= 16) {
    return process.env.CLIENT_PORTAL_SECRET
  }
  if (process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return crypto
      .createHash("sha256")
      .update(`demonk_portal_hmac:${process.env.SUPABASE_SERVICE_ROLE_KEY}`)
      .digest("hex")
  }
  return EPHEMERAL_FALLBACK_SECRET
}

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a)
  const bufB = Buffer.from(b)
  if (bufA.length !== bufB.length) return false
  return crypto.timingSafeEqual(bufA, bufB)
}

export function generateClientCredentials(projectId: string, clientCodeOrId?: string | null): ClientPortalCredentials {
  const cleanIdPart = (clientCodeOrId || projectId).replace(/[^A-Za-z0-9]/g, "").slice(0, 6).toUpperCase()
  const clientId = `DEMONK-CLI-${cleanIdPart}`

  // HMAC-based code keyed by server secret (never a hardcoded literal)
  const hash = crypto
    .createHmac("sha256", getPortalSecret())
    .update(`portal-access:${projectId}`)
    .digest("hex")
  const accessCode = `MONK-${hash.slice(0, 4).toUpperCase()}-${hash.slice(4, 8).toUpperCase()}`

  return { clientId, accessCode }
}

export function verifyClientCredentials(
  projectId: string,
  providedClientId: string,
  providedAccessCode: string,
  clientCodeOrId?: string | null
): boolean {
  if (!providedClientId || !providedAccessCode) return false

  const expected = generateClientCredentials(projectId, clientCodeOrId)
  const normGivenId = providedClientId.trim().toUpperCase()
  const normGivenCode = providedAccessCode.trim().toUpperCase()

  const expectedId = expected.clientId.toUpperCase()
  const expectedShortId = expectedId.replace("DEMONK-CLI-", "")
  const expectedCode = expected.accessCode.toUpperCase()
  const expectedCodeNoPrefix = expectedCode.replace("MONK-", "")
  const expectedCodeCompact = expectedCode.replace(/-/g, "")

  // Strict exact matches only (no substring .includes() matching)
  const idMatches =
    safeEqual(normGivenId, expectedId) ||
    safeEqual(normGivenId, expectedShortId)

  const codeMatches =
    safeEqual(normGivenCode, expectedCode) ||
    safeEqual(normGivenCode, expectedCodeNoPrefix) ||
    safeEqual(normGivenCode, expectedCodeCompact)

  return idMatches && codeMatches
}

export interface PortalSessionPayload {
  token: string
  projectId: string
  exp: number
}

export function createPortalSessionToken(token: string, projectId: string, ttlMs = 1000 * 60 * 60 * 24): string {
  const payload: PortalSessionPayload = {
    token,
    projectId,
    exp: Date.now() + ttlMs,
  }
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url")
  const sig = crypto.createHmac("sha256", getPortalSecret()).update(encoded).digest("base64url")
  return `${encoded}.${sig}`
}

export function verifyPortalSessionToken(
  cookieValue: string | undefined,
  expectedToken?: string
): PortalSessionPayload | null {
  if (!cookieValue || !cookieValue.includes(".")) return null
  const [encoded, sig] = cookieValue.split(".")
  if (!encoded || !sig) return null

  const expectedSig = crypto.createHmac("sha256", getPortalSecret()).update(encoded).digest("base64url")
  if (!safeEqual(sig, expectedSig)) return null

  try {
    const payload = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as PortalSessionPayload
    if (!payload?.token || !payload?.projectId || typeof payload.exp !== "number") return null
    if (Date.now() > payload.exp) return null
    if (expectedToken && !safeEqual(payload.token, expectedToken)) return null
    return payload
  } catch {
    return null
  }
}
