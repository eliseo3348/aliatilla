import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser, unauthorizedResponse } from "@/lib/api-auth"
import { searchUsers } from "@/lib/services/user.service"
import { getWorkspaceMembers } from "@/lib/services/workspace.service"
import { userIsWorkspaceMember } from "@/lib/workspace-guard"

export async function GET(request: NextRequest) {
  const user = await getCurrentUser(request)
  if (!user) return unauthorizedResponse()

  const { searchParams } = new URL(request.url)
  const search = searchParams.get("search") ?? undefined
  const workspaceId = searchParams.get("workspaceId") ?? undefined

  let excludeUserIds: string[] = []
  if (workspaceId) {
    const allowed = await userIsWorkspaceMember(user.id, workspaceId)
    if (allowed) {
      const members = await getWorkspaceMembers(workspaceId)
      excludeUserIds = members.map((m) => m.user_id)
    }
  }

  const users = await searchUsers({
    currentUserId: user.id,
    search: search && search.trim() ? search.trim() : undefined,
    excludeUserIds,
  })

  return NextResponse.json({ users })
}
