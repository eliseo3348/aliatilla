import { NextRequest, NextResponse } from "next/server"
import {
  getCurrentUser,
  unauthorizedResponse,
  forbiddenResponse,
  badRequestResponse,
} from "@/lib/api-auth"
import {
  getTransactions,
  createTransaction,
} from "@/lib/services/transaction.service"
import { userIsWorkspaceMember } from "@/lib/workspace-guard"
import { createTransactionSchema } from "@/lib/validations/transaction.schema"

export async function GET(request: NextRequest) {
  const user = await getCurrentUser(request)
  if (!user) return unauthorizedResponse()

  const { searchParams } = new URL(request.url)
  const workspaceId = searchParams.get("workspaceId")
  const year = searchParams.get("year")
  const month = searchParams.get("month")
  const type = searchParams.get("type") as
    | "EXPENSE"
    | "CONTRIBUTION"
    | null

  if (!workspaceId || !year || !month) {
    return badRequestResponse("workspaceId, year, y month son requeridos")
  }

  const belongs = await userIsWorkspaceMember(user.id, workspaceId)
  if (!belongs) return forbiddenResponse()

  const transactions = await getTransactions({
    workspaceId,
    year: parseInt(year),
    month: parseInt(month),
    type: type || undefined,
  })

  return NextResponse.json({ transactions })
}

export async function POST(request: NextRequest) {
  const user = await getCurrentUser(request)
  if (!user) return unauthorizedResponse()

  try {
    const body = await request.json()
    const parsed = createTransactionSchema.safeParse(body)
    if (!parsed.success) {
      return badRequestResponse(parsed.error.errors[0].message)
    }

    const belongs = await userIsWorkspaceMember(
      user.id,
      parsed.data.workspaceId
    )
    if (!belongs) return forbiddenResponse()

    const transaction = await createTransaction(parsed.data)
    return NextResponse.json({ transaction }, { status: 201 })
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Error al crear transaccion"
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
