import { NextRequest, NextResponse } from "next/server"
import { SUPPORTED_CURRENCIES } from "@/lib/currencies"

export async function GET(_req: NextRequest) {
  return NextResponse.json({
    baseCurrency: "INR",
    rates: SUPPORTED_CURRENCIES,
    timestamp: new Date().toISOString(),
  })
}
