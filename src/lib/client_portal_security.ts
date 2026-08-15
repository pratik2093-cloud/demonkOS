import crypto from "crypto"

export interface ClientPortalCredentials {
  clientId: string
  accessCode: string
}

export function generateClientCredentials(projectId: string, clientCodeOrId?: string | null): ClientPortalCredentials {
  const cleanIdPart = clientCodeOrId ? clientCodeOrId.slice(0, 4).toUpperCase() : projectId.slice(0, 4).toUpperCase()
  const clientId = `DEMONK-CLI-${cleanIdPart}`
  
  // Deterministic clean access code based on projectId
  const hash = crypto.createHash("sha256").update(`${projectId}:demonk_secure_client_portal_pass`).digest("hex")
  const accessCode = `MONK-${hash.slice(0, 4).toUpperCase()}-${hash.slice(4, 8).toUpperCase()}`

  return {
    clientId,
    accessCode,
  }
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
  const expectedCode = expected.accessCode.toUpperCase()

  // Match either full format or suffix
  const idMatches =
    normGivenId === expectedId ||
    normGivenId === expectedId.replace("DEMONK-CLI-", "") ||
    normGivenId.includes(projectId.slice(0, 4).toUpperCase()) ||
    (clientCodeOrId && normGivenId.includes(clientCodeOrId.slice(0, 4).toUpperCase()))

  const codeMatches =
    normGivenCode === expectedCode ||
    normGivenCode === expectedCode.replace("MONK-", "") ||
    normGivenCode === expectedCode.replace(/-/g, "")

  return Boolean(idMatches && codeMatches)
}
