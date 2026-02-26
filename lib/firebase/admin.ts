import { initializeApp, getApps, cert, type App } from "firebase-admin/app"
import { getAuth, type Auth } from "firebase-admin/auth"

let app: App | null = null
let adminAuth: Auth | null = null

function parseServiceAccountKey(): Record<string, string> | null {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_KEY
  if (!raw) return null
  try {
    return JSON.parse(raw)
  } catch {
    return null
  }
}

function getAdminApp(): App | null {
  if (app) return app
  const apps = getApps()
  if (apps.length > 0) {
    app = apps[0]
    return app
  }
  const serviceAccount = parseServiceAccountKey()
  if (!serviceAccount) return null
  app = initializeApp({
    credential: cert(serviceAccount as Parameters<typeof cert>[0]),
  })
  return app
}

export function getAdminAuth(): Auth | null {
  if (adminAuth) return adminAuth
  const adminApp = getAdminApp()
  if (!adminApp) return null
  adminAuth = getAuth(adminApp)
  return adminAuth
}
