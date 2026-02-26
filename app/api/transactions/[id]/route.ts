import { NextRequest, NextResponse } from "next/server"
import {
  getCurrentUser,
  unauthorizedResponse,
  forbiddenResponse,
  notFoundResponse,
  badRequestResponse,
} from "@/lib/api-auth"
import {
  getTransactionById,
  updateTransaction,
  deleteTransaction,
} from "@/lib/services/transaction.service"
import { userIsWorkspaceMember } from "@/lib/workspace-guard"
import { updateTransactionSchema } from "@/lib/validations/transaction.schema"

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser(request)
  if (!user) return unauthorizedResponse()

  const { id } = await params
  const transaction = await getTransactionById(id)
  if (!transaction) return notFoundResponse()

  const belongs = await userIsWorkspaceMember(
    user.id,
    (transaction as { workspace_id: string }).workspace_id
  )
  if (!belongs) return forbiddenResponse()

  return NextResponse.json({ transaction })
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser(request)
  if (!user) return unauthorizedResponse()

  const { id } = await params
  const existing = await getTransactionById(id)
  if (!existing) return notFoundResponse()

  const belongs = await userIsWorkspaceMember(
    user.id,
    (existing as { workspace_id: string }).workspace_id
  )
  if (!belongs) return forbiddenResponse()

  try {
    const body = await request.json()
    const parsed = updateTransactionSchema.safeParse(body)
    if (!parsed.success) {
      return badRequestResponse(parsed.error.errors[0].message)
    }

    const transaction = await updateTransaction(id, parsed.data)
    return NextResponse.json({ transaction })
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
  const existing = await getTransactionById(id)
  if (!existing) return notFoundResponse()

  const belongs = await userIsWorkspaceMember(
    user.id,
    (existing as { workspace_id: string }).workspace_id
  )
  if (!belongs) return forbiddenResponse()

  try {
    await deleteTransaction(id)
    return NextResponse.json({ success: true })
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Error al eliminar"
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
