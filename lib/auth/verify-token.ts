import { getAdminAuth } from "@/lib/firebase/admin"

export async function verifyIdToken(token: string) {
  try {
    const adminAuth = getAdminAuth()
    if (!adminAuth) return null
    const decodedToken = await adminAuth.verifyIdToken(token)
    return decodedToken
  } catch {
    return null
  }
}
