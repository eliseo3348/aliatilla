import { NextRequest, NextResponse } from "next/server"
import {
  getCurrentUser,
  unauthorizedResponse,
  forbiddenResponse,
  notFoundResponse,
  badRequestResponse,
} from "@/lib/api-auth"
import {
  getFundById,
  updateFund,
  deleteFund,
  getFundBalance,
} from "@/lib/services/fund.service"
import { userIsWorkspaceMember } from "@/lib/workspace-guard"
import { updateFundSchema } from "@/lib/validations/fund.schema"

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser(request)
  if (!user) return unauthorizedResponse()

  const { id } = await params
  const fund = await getFundById(id)
  if (!fund) return notFoundResponse()

  const belongs = await userIsWorkspaceMember(user.id, (fund as { workspace_id: string }).workspace_id)
  if (!belongs) return forbiddenResponse()

  const balance = await getFundBalance(id)
  return NextResponse.json({ fund: { ...fund, balance } })
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser(request)
  if (!user) return unauthorizedResponse()

  const { id } = await params
  const fund = await getFundById(id)
  if (!fund) return notFoundResponse()

  const belongs = await userIsWorkspaceMember(user.id, (fund as { workspace_id: string }).workspace_id)
  if (!belongs) return forbiddenResponse()

  try {
    const body = await request.json()
    const parsed = updateFundSchema.safeParse(body)
    if (!parsed.success) {
      return badRequestResponse(parsed.error.errors[0].message)
    }

    const updated = await updateFund(id, parsed.data)
    return NextResponse.json({ fund: updated })
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Error al actualizar"
    return NextResponse.json({ error: message }, { status: 500 })
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser(request)
  if (!user) return unauthorizedResponse()

  const { id } = await params
  const fund = await getFundById(id)
  if (!fund) return notFoundResponse()

  const belongs = await userIsWorkspaceMember(user.id, (fund as { workspace_id: string }).workspace_id)
  if (!belongs) return forbiddenResponse()

  try {
    await deleteFund(id)
    return NextResponse.json({ success: true })
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Error al eliminar"
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
