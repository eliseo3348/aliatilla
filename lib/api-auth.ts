import { NextRequest, NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"
import { initializeApp, getApps, cert } from "firebase-admin/app"
import { getAuth } from "firebase-admin/auth"

export type AuthenticatedUser = {
  id: string
  firebaseUid: string
  email: string
  name: string | null
}

function getAdminAuth() {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_KEY
  if (!raw) return null
  try {
    const apps = getApps()
    const app =
      apps.length > 0
        ? apps[0]
        : initializeApp({ credential: cert(JSON.parse(raw)) })
    return getAuth(app)
  } catch {
    return null
  }
}

export function getSql() {
  const dbUrl = process.env.DATABASE_URL
  if (!dbUrl) return null
  return neon(dbUrl)
}

export async function getCurrentUser(
  request: NextRequest
): Promise<AuthenticatedUser | null> {
  const authHeader = request.headers.get("authorization")
  if (!authHeader?.startsWith("Bearer ")) return null

  const adminAuth = getAdminAuth()
  if (!adminAuth) return null

  let decoded
  try {
    decoded = await adminAuth.verifyIdToken(authHeader.slice(7))
  } catch {
    return null
  }

  const sql = getSql()
  if (!sql) return null

  const users = await sql`
    SELECT id, firebase_uid, email, name
    FROM users
    WHERE firebase_uid = ${decoded.uid}
    LIMIT 1
  `

  if (!users[0]) return null

  return {
    id: users[0].id,
    firebaseUid: users[0].firebase_uid,
    email: users[0].email,
    name: users[0].name,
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
