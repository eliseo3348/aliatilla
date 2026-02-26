// Shim: redirects to /api/v2/signup. This file exists because Turbopack's
// compiled chunk at .next/dev/server/app/api/auth/register/route.js still loads this path.
import { NextRequest } from "next/server"

export async function POST(request: NextRequest) {
  const { POST: handler } = await import("@/app/api/v2/signup/route")
  return handler(request)
}
