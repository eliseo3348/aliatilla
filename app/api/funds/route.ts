import { NextRequest, NextResponse } from "next/server"
import {
  getCurrentUser,
  unauthorizedResponse,
  forbiddenResponse,
  badRequestResponse,
} from "@/lib/api-auth"
import {
  getFundsWithBalances,
  createFund,
} from "@/lib/services/fund.service"
import { userIsWorkspaceMember } from "@/lib/workspace-guard"
import { createFundSchema } from "@/lib/validations/fund.schema"

export async function GET(request: NextRequest) {
  const user = await getCurrentUser(request)
  if (!user) return unauthorizedResponse()

  const { searchParams } = new URL(request.url)
  const workspaceId = searchParams.get("workspaceId")
  if (!workspaceId) return badRequestResponse("workspaceId es requerido")

  const belongs = await userIsWorkspaceMember(user.id, workspaceId)
  if (!belongs) return forbiddenResponse()

  const funds = await getFundsWithBalances(workspaceId)
  return NextResponse.json({ funds })
}

export async function POST(request: NextRequest) {
  const user = await getCurrentUser(request)
  if (!user) return unauthorizedResponse()

  try {
    const body = await request.json()
    const parsed = createFundSchema.safeParse(body)
    if (!parsed.success) {
      return badRequestResponse(parsed.error.errors[0].message)
    }

    const belongs = await userIsWorkspaceMember(
      user.id,
      parsed.data.workspaceId
    )
    if (!belongs) return forbiddenResponse()

    const fund = await createFund(parsed.data)
    return NextResponse.json({ fund }, { status: 201 })
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Error al crear fondo"
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
