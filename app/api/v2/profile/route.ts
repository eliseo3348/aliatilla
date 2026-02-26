import { NextRequest, NextResponse } from "next/server"
import { neon } from "@neondatabase/serverless"
import { initializeApp, getApps, cert } from "firebase-admin/app"
import { getAuth } from "firebase-admin/auth"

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

export async function GET(request: NextRequest) {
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

    const dbUrl = process.env.DATABASE_URL
    if (!dbUrl) {
      return NextResponse.json({ error: "DATABASE_URL no configurado" }, { status: 500 })
    }

    const sql = neon(dbUrl)
    const users = await sql`
      SELECT id, firebase_uid, email, name
      FROM users
      WHERE firebase_uid = ${decoded.uid}
      LIMIT 1
    `

    if (!users[0]) {
      return NextResponse.json({ error: "Usuario no encontrado" }, { status: 404 })
    }

    return NextResponse.json({
      user: {
        id: users[0].id,
        firebaseUid: users[0].firebase_uid,
        email: users[0].email,
        name: users[0].name,
      },
    })
  } catch {
    return NextResponse.json({ error: "Error interno" }, { status: 500 })
  }
}
