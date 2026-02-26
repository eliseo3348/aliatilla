// Shim: redirects to /api/v2/profile. This file exists because Turbopack's
// compiled chunk at .next/dev/server/app/api/auth/me/route.js still loads this path.
import { NextRequest } from "next/server"

export async function GET(request: NextRequest) {
  const { GET: handler } = await import("@/app/api/v2/profile/route")
  return handler(request)
}
