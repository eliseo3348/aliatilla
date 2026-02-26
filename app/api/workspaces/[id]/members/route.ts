import { NextRequest, NextResponse } from "next/server"
import {
  getCurrentUser,
  unauthorizedResponse,
  forbiddenResponse,
  notFoundResponse,
  badRequestResponse,
} from "@/lib/api-auth"
import { userIsWorkspaceMember } from "@/lib/workspace-guard"
import { getWorkspaceMembers, getWorkspaceById, addWorkspaceMember } from "@/lib/services/workspace.service"

export async function GET(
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

  const members = await getWorkspaceMembers(workspaceId)
  const list = members.map((m) => ({
    id: m.id,
    workspaceId: m.workspace_id,
    userId: m.user_id,
    createdAt: m.created_at,
    user: { id: m.user_id, name: m.user_name, email: m.user_email },
  }))
  return NextResponse.json({ members: list })
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser(request)
  if (!user) return unauthorizedResponse()

  const { id: workspaceId } = await params
  const allowed = await userIsWorkspaceMember(user.id, workspaceId)
  if (!allowed) return forbiddenResponse()

  let body: { userId?: string }
  try {
    body = await request.json()
  } catch {
    return badRequestResponse("Cuerpo inválido")
  }
  const userIdToAdd = typeof body.userId === "string" ? body.userId.trim() : ""
  if (!userIdToAdd) return badRequestResponse("userId es requerido")

  const result = await addWorkspaceMember(workspaceId, userIdToAdd, user.id)
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 })
  }
  return NextResponse.json({ success: true }, { status: 201 })
}
