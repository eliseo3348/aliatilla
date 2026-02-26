import { NextRequest, NextResponse } from "next/server"
import {
  getCurrentUser,
  unauthorizedResponse,
  forbiddenResponse,
  badRequestResponse,
  notFoundResponse,
} from "@/lib/api-auth"
import { userIsWorkspaceMember } from "@/lib/workspace-guard"
import {
  getWorkspaceById,
  updateWorkspaceName,
  archiveWorkspace,
} from "@/lib/services/workspace.service"

export async function PATCH(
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

  let body: { name?: string }
  try {
    body = await request.json()
  } catch {
    return badRequestResponse("Cuerpo inválido")
  }
  const name = typeof body.name === "string" ? body.name.trim() : ""
  if (!name) return badRequestResponse("name es requerido")

  const updated = await updateWorkspaceName(workspaceId, name)
  if (!updated) return notFoundResponse("Planilla no encontrada")
  return NextResponse.json({
    workspace: {
      id: updated.id,
      name: updated.name,
      type: updated.type,
      archivedAt: updated.archived_at,
      createdAt: updated.created_at,
      updatedAt: updated.updated_at,
    },
  })
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser(_request)
  if (!user) return unauthorizedResponse()

  const { id: workspaceId } = await params
  const allowed = await userIsWorkspaceMember(user.id, workspaceId)
  if (!allowed) return forbiddenResponse()

  const workspace = await getWorkspaceById(workspaceId)
  if (!workspace) return notFoundResponse("Planilla no encontrada")
  if (workspace.type === "PERSONAL") {
    return badRequestResponse("No se puede archivar la planilla personal")
  }

  const ok = await archiveWorkspace(workspaceId)
  if (!ok) {
    return badRequestResponse("No se puede archivar la planilla personal")
  }
  return NextResponse.json({ ok: true })
}
