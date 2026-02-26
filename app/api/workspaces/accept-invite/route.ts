import { NextRequest, NextResponse } from "next/server"
import {
  getCurrentUser,
  unauthorizedResponse,
  badRequestResponse,
} from "@/lib/api-auth"
import { acceptWorkspaceInvite } from "@/lib/services/workspace.service"

export async function POST(request: NextRequest) {
  const user = await getCurrentUser(request)
  if (!user) return unauthorizedResponse()

  let body: { token?: string }
  try {
    body = await request.json()
  } catch {
    return badRequestResponse("Cuerpo inválido")
  }
  const token = typeof body.token === "string" ? body.token.trim() : ""
  if (!token) return badRequestResponse("token es requerido")

  const result = await acceptWorkspaceInvite(token, user.id)
  if (!result) {
    return NextResponse.json(
      { error: "Invitación no válida, expirada o planilla llena" },
      { status: 400 }
    )
  }
  return NextResponse.json({ workspaceId: result.workspaceId }, { status: 200 })
}
