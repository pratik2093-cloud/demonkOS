import http from "http"

interface RouteTest {
  path: string
  expectedStatus: number[]
  description: string
}

const routesToTest: RouteTest[] = [
  { path: "/auth/login", expectedStatus: [200], description: "Login Page" },
  { path: "/api/fx-rates", expectedStatus: [200], description: "FX Rates API" },
  { path: "/manifest.webmanifest", expectedStatus: [200], description: "PWA Web Manifest" },
  { path: "/dashboard", expectedStatus: [200, 307, 308], description: "Dashboard Home (Auth Guarded)" },
  { path: "/dashboard/projects", expectedStatus: [200, 307, 308], description: "Projects Hub" },
  { path: "/dashboard/work", expectedStatus: [200, 307, 308], description: "Work & Rapid Timer Hub" },
  { path: "/dashboard/team", expectedStatus: [200, 307, 308], description: "Team & HR Hub" },
  { path: "/dashboard/clients", expectedStatus: [200, 307, 308], description: "Client CRM Hub" },
  { path: "/dashboard/deals", expectedStatus: [200, 307, 308], description: "BD Scoping Pipeline" },
  { path: "/dashboard/intelligence", expectedStatus: [200, 307, 308], description: "Studio Intelligence Dashboard" },
  { path: "/dashboard/invoices", expectedStatus: [200, 307, 308], description: "Invoicing & Revenue Hub" },
  { path: "/dashboard/rate-card", expectedStatus: [200, 307, 308], description: "Rate Card & Cost Engine" },
  { path: "/dashboard/security", expectedStatus: [200, 307, 308], description: "Security & Governance Hub" },
]

function checkRoute(route: RouteTest): Promise<{ path: string; status: number; passed: boolean; desc: string }> {
  return new Promise((resolve) => {
    const req = http.get(`http://localhost:3000${route.path}`, (res) => {
      const status = res.statusCode || 0
      const passed = route.expectedStatus.includes(status)
      resolve({ path: route.path, status, passed, desc: route.description })
    })
    req.on("error", (e) => {
      resolve({ path: route.path, status: 0, passed: false, desc: `${route.description} (Error: ${e.message})` })
    })
    req.setTimeout(5000, () => {
      req.destroy()
      resolve({ path: route.path, status: 0, passed: false, desc: `${route.description} (Timeout)` })
    })
  })
}

async function runSmokeTests() {
  console.log("==========================================================================================")
  console.log("🚀 PRODUCTION DEPLOYMENT SMOKE & LIVE ROUTE AUDIT")
  console.log("==========================================================================================\n")

  let passed = 0
  let failed = 0

  for (const r of routesToTest) {
    const result = await checkRoute(r)
    if (result.passed) {
      console.log(`  ✅ [${result.status}] ${result.desc.padEnd(45)} -> ${result.path}`)
      passed++
    } else {
      console.log(`  ❌ [${result.status}] ${result.desc.padEnd(45)} -> ${result.path}`)
      failed++
    }
  }

  console.log("\n==========================================================================================")
  console.log(`📊 SMOKE AUDIT SUMMARY: ${passed}/${routesToTest.length} Routes Operational | Failed: ${failed}`)
  console.log("==========================================================================================\n")
}

runSmokeTests()
