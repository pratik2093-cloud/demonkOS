import { NextRequest, NextResponse } from "next/server"
import { getTeamResources } from "@/lib/resources_store"

export async function GET(_req: NextRequest) {
  const resources = getTeamResources()
  return NextResponse.json({
    baseCapacityHours: 40,
    weeksCount: 4,
    resources,
    timestamp: new Date().toISOString(),
  })
}
