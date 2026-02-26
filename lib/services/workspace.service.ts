import { getDb } from "@/lib/db/client"
import cuid from "cuid"

const MAX_WORKSPACES_PER_USER = 100
const PERSONAL_DEFAULT_NAME = "Mi planilla"
const INVITE_EXPIRY_DAYS = 7

export type WorkspaceRow = {
  id: string
  name: string
  type: "PERSONAL" | "SHARED"
  archived_at: Date | null
  created_at: Date
  updated_at: Date
}

export type WorkspaceMemberRow = {
  id: string
  workspace_id: string
  user_id: string
  created_at: Date
}

export async function getWorkspacesByUserId(
  userId: string,
  options: { archived?: boolean } = {}
): Promise<WorkspaceRow[]> {
  const sql = getDb()
  if (!sql) return []

  const includeArchived = options.archived ?? false
  const rows = includeArchived
    ? await sql`
        SELECT w.id, w.name, w.type, w.archived_at, w.created_at, w.updated_at
        FROM workspaces w
        INNER JOIN workspace_members wm ON wm.workspace_id = w.id
        WHERE wm.user_id = ${userId} AND w.archived_at IS NOT NULL
        ORDER BY w.updated_at DESC
      `
    : await sql`
        SELECT w.id, w.name, w.type, w.archived_at, w.created_at, w.updated_at
        FROM workspaces w
        INNER JOIN workspace_members wm ON wm.workspace_id = w.id
        WHERE wm.user_id = ${userId} AND w.archived_at IS NULL
        ORDER BY w.created_at ASC
      `
  return rows as WorkspaceRow[]
}

export async function ensurePersonalWorkspace(userId: string): Promise<WorkspaceRow | null> {
  const sql = getDb()
  if (!sql) return null

  const existing = await sql`
    SELECT w.id, w.name, w.type, w.archived_at, w.created_at, w.updated_at
    FROM workspaces w
    INNER JOIN workspace_members wm ON wm.workspace_id = w.id
    WHERE wm.user_id = ${userId} AND w.type = 'PERSONAL' AND w.archived_at IS NULL
    LIMIT 1
  `
  if (existing.length > 0) return existing[0] as WorkspaceRow

  const workspaceId = cuid()
  const memberId = cuid()
  await sql`
    INSERT INTO workspaces (id, name, type, created_at, updated_at)
    VALUES (${workspaceId}, ${PERSONAL_DEFAULT_NAME}, 'PERSONAL', NOW(), NOW())
  `
  await sql`
    INSERT INTO workspace_members (id, workspace_id, user_id, created_at)
    VALUES (${memberId}, ${workspaceId}, ${userId}, NOW())
  `
  const [created] = await sql`
    SELECT id, name, type, archived_at, created_at, updated_at FROM workspaces WHERE id = ${workspaceId}
  `
  return created as WorkspaceRow
}

export async function countWorkspacesByUserId(userId: string): Promise<number> {
  const sql = getDb()
  if (!sql) return 0
  const [row] = await sql`
    SELECT COUNT(*)::int as count
    FROM workspace_members wm
    INNER JOIN workspaces w ON w.id = wm.workspace_id
    WHERE wm.user_id = ${userId} AND w.archived_at IS NULL
  `
  return row?.count ?? 0
}

export async function createSharedWorkspace(
  userId: string,
  name: string
): Promise<WorkspaceRow | null> {
  const sql = getDb()
  if (!sql) return null

  const count = await countWorkspacesByUserId(userId)
  if (count >= MAX_WORKSPACES_PER_USER) return null

  const workspaceId = cuid()
  const memberId = cuid()
  await sql`
    INSERT INTO workspaces (id, name, type, created_at, updated_at)
    VALUES (${workspaceId}, ${name}, 'SHARED', NOW(), NOW())
  `
  await sql`
    INSERT INTO workspace_members (id, workspace_id, user_id, created_at)
    VALUES (${memberId}, ${workspaceId}, ${userId}, NOW())
  `
  const [created] = await sql`
    SELECT id, name, type, archived_at, created_at, updated_at FROM workspaces WHERE id = ${workspaceId}
  `
  return created as WorkspaceRow
}

export async function getWorkspaceById(workspaceId: string): Promise<WorkspaceRow | null> {
  const sql = getDb()
  if (!sql) return null
  const rows = await sql`
    SELECT id, name, type, archived_at, created_at, updated_at FROM workspaces WHERE id = ${workspaceId}
  `
  return (rows[0] as WorkspaceRow) ?? null
}

export async function updateWorkspaceName(
  workspaceId: string,
  name: string
): Promise<WorkspaceRow | null> {
  const sql = getDb()
  if (!sql) return null
  await sql`
    UPDATE workspaces SET name = ${name}, updated_at = NOW() WHERE id = ${workspaceId}
  `
  return getWorkspaceById(workspaceId)
}

export async function archiveWorkspace(workspaceId: string): Promise<boolean> {
  const sql = getDb()
  if (!sql) return false
  const w = await getWorkspaceById(workspaceId)
  if (!w || w.type === "PERSONAL") return false
  await sql`
    UPDATE workspaces SET archived_at = NOW(), updated_at = NOW() WHERE id = ${workspaceId}
  `
  return true
}

export async function getWorkspaceMemberCount(workspaceId: string): Promise<number> {
  const sql = getDb()
  if (!sql) return 0
  const [row] = await sql`
    SELECT COUNT(*)::int as count FROM workspace_members WHERE workspace_id = ${workspaceId}
  `
  return row?.count ?? 0
}

function randomToken(): string {
  return cuid() + cuid()
}

export async function createWorkspaceInvite(
  workspaceId: string,
  email: string,
  inviterUserId: string
): Promise<{ inviteId: string; token: string; link: string } | null> {
  const sql = getDb()
  if (!sql) return null

  const w = await getWorkspaceById(workspaceId)
  if (!w || w.type !== "SHARED") return null
  const memberCount = await getWorkspaceMemberCount(workspaceId)
  if (memberCount >= 2) return null

  const isMember = await sql`
    SELECT 1 FROM workspace_members WHERE workspace_id = ${workspaceId} AND user_id = ${inviterUserId} LIMIT 1
  `
  if (isMember.length === 0) return null

  const token = randomToken()
  const expiresAt = new Date()
  expiresAt.setDate(expiresAt.getDate() + INVITE_EXPIRY_DAYS)
  const inviteId = cuid()
  await sql`
    INSERT INTO workspace_invites (id, workspace_id, email, token, expires_at, created_at)
    VALUES (${inviteId}, ${workspaceId}, ${email}, ${token}, ${expiresAt}, NOW())
  `
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || ""
  const link = `${baseUrl}/join?token=${token}`
  return { inviteId, token, link }
}

export async function acceptWorkspaceInvite(
  token: string,
  userId: string
): Promise<{ workspaceId: string } | null> {
  const sql = getDb()
  if (!sql) return null

  const invites = await sql`
    SELECT id, workspace_id, email, expires_at, accepted_at
    FROM workspace_invites
    WHERE token = ${token}
    LIMIT 1
  `
  const invite = invites[0]
  if (!invite) return null
  if (invite.accepted_at) {
    const member = await sql`
      SELECT 1 FROM workspace_members WHERE workspace_id = ${invite.workspace_id} AND user_id = ${userId} LIMIT 1
    `
    if (member.length > 0) return { workspaceId: invite.workspace_id }
    return null
  }
  if (new Date(invite.expires_at) < new Date()) return null

  const memberCount = await getWorkspaceMemberCount(invite.workspace_id)
  if (memberCount >= 2) return null

  const memberId = cuid()
  await sql`
    INSERT INTO workspace_members (id, workspace_id, user_id, created_at)
    VALUES (${memberId}, ${invite.workspace_id}, ${userId}, NOW())
    ON CONFLICT (workspace_id, user_id) DO NOTHING
  `
  await sql`
    UPDATE workspace_invites SET accepted_at = NOW() WHERE id = ${invite.id}
  `
  return { workspaceId: invite.workspace_id }
}

export type WorkspaceMemberWithUser = {
  id: string
  workspace_id: string
  user_id: string
  created_at: Date
  user_name: string | null
  user_email: string
}

export async function getWorkspaceMembers(workspaceId: string): Promise<WorkspaceMemberWithUser[]> {
  const sql = getDb()
  if (!sql) return []
  const rows = await sql`
    SELECT wm.id, wm.workspace_id, wm.user_id, wm.created_at,
           u.name as user_name, u.email as user_email
    FROM workspace_members wm
    INNER JOIN users u ON u.id = wm.user_id
    WHERE wm.workspace_id = ${workspaceId}
    ORDER BY wm.created_at ASC
  `
  return rows as WorkspaceMemberWithUser[]
}

/** Agrega un usuario a una planilla compartida (máx 2). Quien invita debe ser miembro. */
export async function addWorkspaceMember(
  workspaceId: string,
  userIdToAdd: string,
  inviterUserId: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  const sql = getDb()
  if (!sql) return { ok: false, error: "Error de configuración" }

  const w = await getWorkspaceById(workspaceId)
  if (!w) return { ok: false, error: "Planilla no encontrada" }
  if (w.type !== "SHARED") return { ok: false, error: "Solo planillas compartidas permiten agregar miembros" }

  const memberCount = await getWorkspaceMemberCount(workspaceId)
  if (memberCount >= 2) return { ok: false, error: "La planilla ya tiene 2 miembros" }

  const inviterIsMember = await sql`
    SELECT 1 FROM workspace_members WHERE workspace_id = ${workspaceId} AND user_id = ${inviterUserId} LIMIT 1
  `
  if (inviterIsMember.length === 0) return { ok: false, error: "No tienes permiso en esta planilla" }

  const alreadyMember = await sql`
    SELECT 1 FROM workspace_members WHERE workspace_id = ${workspaceId} AND user_id = ${userIdToAdd} LIMIT 1
  `
  if (alreadyMember.length > 0) return { ok: false, error: "Ese usuario ya es miembro" }

  const memberId = cuid()
  await sql`
    INSERT INTO workspace_members (id, workspace_id, user_id, created_at)
    VALUES (${memberId}, ${workspaceId}, ${userIdToAdd}, NOW())
  `
  return { ok: true }
}
