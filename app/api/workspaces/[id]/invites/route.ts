import { NextRequest, NextResponse } from "next/server"
import {
  getCurrentUser,
  unauthorizedResponse,
  forbiddenResponse,
  badRequestResponse,
  notFoundResponse,
} from "@/lib/api-auth"
import { userIsWorkspaceMember } from "@/lib/workspace-guard"
import { createWorkspaceInvite, getWorkspaceById } from "@/lib/services/workspace.service"

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser(request)
  if (!user) return unauthorizedResponse()

  const { id: workspaceId } = await params
  const allowed = await userIsWorkspaceMember(user.id, workspaceId)
  if (!allowed) return forbiddenResponse()

  const workspace = await getWorkspaceById(workspaceId)
  if (!workspace) return notFoundResponse("Planilla no encontrada")
  if (workspace.type !== "SHARED") {
    return badRequestResponse("Solo las planillas compartidas permiten invitaciones")
  }

  let body: { email?: string }
  try {
    body = await request.json()
  } catch {
    return badRequestResponse("Cuerpo inválido")
  }
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : ""
  if (!email) return badRequestResponse("email es requerido")

  const result = await createWorkspaceInvite(workspaceId, email, user.id)
  if (!result) {
    return NextResponse.json(
      { error: "No se pudo crear la invitación (máximo 2 miembros o planilla no compartida)" },
      { status: 400 }
    )
  }
  return NextResponse.json(
    { inviteId: result.inviteId, token: result.token, link: result.link },
    { status: 201 }
  )
}
