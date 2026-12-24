import { NextRequest, NextResponse } from "next/server"
import { getTeamResources } from "@/lib/resources_store"
import { requireAuth } from "@/lib/auth"

export async function GET(_req: NextRequest) {
  const auth = await requireAuth()
  if (!auth.ok) return auth.response
  const resources = getTeamResources()
  return NextResponse.json({
    baseCapacityHours: 40,
    weeksCount: 4,
    resources,
    timestamp: new Date().toISOString(),
  })
}
