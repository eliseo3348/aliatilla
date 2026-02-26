import { NextRequest, NextResponse } from "next/server"
import {
  getCurrentUser,
  unauthorizedResponse,
  forbiddenResponse,
  badRequestResponse,
} from "@/lib/api-auth"
import { userIsWorkspaceMember } from "@/lib/workspace-guard"
import { calculateMonthlyReport } from "@/lib/services/report.service"

export async function GET(request: NextRequest) {
  const user = await getCurrentUser(request)
  if (!user) return unauthorizedResponse()

  const { searchParams } = new URL(request.url)
  const workspaceId = searchParams.get("workspaceId")
  const year = searchParams.get("year")
  const month = searchParams.get("month")

  if (!workspaceId || !year || !month) {
    return badRequestResponse("workspaceId, year, y month son requeridos")
  }

  const belongs = await userIsWorkspaceMember(user.id, workspaceId)
  if (!belongs) return forbiddenResponse()

  try {
    const report = await calculateMonthlyReport(
      workspaceId,
      parseInt(year),
      parseInt(month)
    )
    return NextResponse.json({ report })
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Error al generar reporte"
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
