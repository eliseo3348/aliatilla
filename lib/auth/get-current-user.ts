// Auth helper - uses Neon serverless driver
import { NextRequest, NextResponse } from "next/server"
import { verifyIdToken } from "./verify-token"
import { getDb } from "@/lib/db/client"

export type AuthenticatedUser = {
  id: string
  firebaseUid: string
  email: string
  name: string | null
  memberships: {
    id: string
    householdId: string
    role: string
    household: {
      id: string
      name: string
    }
  }[]
}

export async function getCurrentUser(
  request: NextRequest
): Promise<AuthenticatedUser | null> {
  const authHeader = request.headers.get("authorization")
  if (!authHeader?.startsWith("Bearer ")) {
    return null
  }

  const token = authHeader.slice(7)
  const decoded = await verifyIdToken(token)
  if (!decoded) {
    return null
  }

  const sql = getDb()
  if (!sql) return null

  const users = await sql`
    SELECT u.*,
      json_agg(
        json_build_object(
          'id', hm.id,
          'householdId', hm.household_id,
          'role', hm.role,
          'household', json_build_object('id', h.id, 'name', h.name)
        )
      ) FILTER (WHERE hm.id IS NOT NULL) as memberships
    FROM users u
    LEFT JOIN household_members hm ON hm.user_id = u.id
    LEFT JOIN households h ON h.id = hm.household_id
    WHERE u.firebase_uid = ${decoded.uid}
    GROUP BY u.id
  `

  if (!users[0]) return null

  return {
    id: users[0].id,
    firebaseUid: users[0].firebase_uid,
    email: users[0].email,
    name: users[0].name,
    memberships: users[0].memberships || [],
  }
}

export function unauthorizedResponse(message = "No autorizado") {
  return NextResponse.json({ error: message }, { status: 401 })
}

export function forbiddenResponse(message = "Sin permisos") {
  return NextResponse.json({ error: message }, { status: 403 })
}

export function notFoundResponse(message = "No encontrado") {
  return NextResponse.json({ error: message }, { status: 404 })
}

export function badRequestResponse(message: string) {
  return NextResponse.json({ error: message }, { status: 400 })
}
