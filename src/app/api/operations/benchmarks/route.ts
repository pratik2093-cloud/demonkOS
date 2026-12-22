import { NextResponse } from "next/server"
import { HISTORICAL_SERVICE_BENCHMARKS } from "@/lib/project_intelligence"
import { requireAuth } from "@/lib/auth"

export async function GET(request: Request) {
  const auth = await requireAuth()
  if (!auth.ok) return auth.response
  try {
    const { searchParams } = new URL(request.url)
    const serviceType = searchParams.get("serviceType")
    if (serviceType && HISTORICAL_SERVICE_BENCHMARKS[serviceType]) {
      return NextResponse.json(HISTORICAL_SERVICE_BENCHMARKS[serviceType])
    }
    return NextResponse.json(HISTORICAL_SERVICE_BENCHMARKS)
  } catch (error) {
    console.error("GET Benchmarks error:", error)
    return NextResponse.json({ error: "Failed to fetch benchmarks" }, { status: 500 })
  }
}
