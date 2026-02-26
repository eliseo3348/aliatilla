import { NextRequest, NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"
import { initializeApp, getApps, cert } from "firebase-admin/app"
import { getAuth } from "firebase-admin/auth"
import { z } from "zod"
import cuid from "cuid"

const PERSONAL_WORKSPACE_NAME = "Mi planilla"

const registerSchema = z.object({
  firebaseUid: z.string().min(1),
  email: z.string().email("Email invalido"),
  name: z.string().min(1, "Nombre es requerido").max(100),
})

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

export async function POST(request: NextRequest) {
  try {
    const authHeader = request.headers.get("authorization")
    if (!authHeader?.startsWith("Bearer ")) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 })
    }

    const adminAuth = getAdminAuth()
    if (!adminAuth) {
      return NextResponse.json({ error: "Firebase Admin no configurado" }, { status: 500 })
    }

    let decoded
    try {
      decoded = await adminAuth.verifyIdToken(authHeader.slice(7))
    } catch {
      return NextResponse.json({ error: "Token invalido" }, { status: 401 })
    }

    const body = await request.json()
    const parsed = registerSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0].message },
        { status: 400 }
      )
    }

    if (parsed.data.firebaseUid !== decoded.uid) {
      return NextResponse.json({ error: "UID no coincide" }, { status: 400 })
    }

    const dbUrl = process.env.DATABASE_URL
    if (!dbUrl) {
      return NextResponse.json({ error: "DATABASE_URL no configurado" }, { status: 500 })
    }

    const sql = neon(dbUrl)
    const { firebaseUid, email, name } = parsed.data

    const userId = cuid()
    const workspaceId = cuid()
    const memberId = cuid()

    const [user] = await sql`
      INSERT INTO users (id, firebase_uid, email, name)
      VALUES (${userId}, ${firebaseUid}, ${email}, ${name})
      RETURNING *
    `

    await sql`
      INSERT INTO workspaces (id, name, type, created_at, updated_at)
      VALUES (${workspaceId}, ${PERSONAL_WORKSPACE_NAME}, 'PERSONAL', NOW(), NOW())
    `

    await sql`
      INSERT INTO workspace_members (id, workspace_id, user_id, created_at)
      VALUES (${memberId}, ${workspaceId}, ${userId}, NOW())
    `

    return NextResponse.json({ user }, { status: 201 })
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Error al registrar"
    if (message.includes("unique") || message.includes("duplicate")) {
      return NextResponse.json({ error: "El usuario ya existe" }, { status: 400 })
    }
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
