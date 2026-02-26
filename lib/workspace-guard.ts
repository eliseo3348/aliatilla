import { getDb } from "@/lib/db/client"

export async function userIsWorkspaceMember(
  userId: string,
  workspaceId: string
): Promise<boolean> {
  const sql = getDb()
  if (!sql) return false

  const rows = await sql`
    SELECT 1 FROM workspace_members
    WHERE workspace_id = ${workspaceId} AND user_id = ${userId}
    LIMIT 1
  `
  return rows.length > 0
}
