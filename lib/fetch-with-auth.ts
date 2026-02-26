import { getFirebaseAuth } from "@/lib/firebase-app"

export async function fetchWithAuth(
  url: string,
  options: RequestInit = {}
): Promise<Response> {
  const auth = getFirebaseAuth()
  const user = auth?.currentUser
  if (!user) {
    throw new Error("No hay sesion activa")
  }

  const token = await user.getIdToken()

  const headers = new Headers(options.headers)
  headers.set("Authorization", `Bearer ${token}`)
  if (!headers.has("Content-Type") && options.body) {
    headers.set("Content-Type", "application/json")
  }

  return fetch(url, {
    ...options,
    headers,
  })
}

/** Parsea el body de la respuesta como JSON sin lanzar si viene vacío o inválido. */
export async function parseJsonResponse<T = Record<string, unknown>>(
  res: Response
): Promise<T> {
  const text = await res.text()
  if (!text?.trim()) return {} as T
  try {
    return JSON.parse(text) as T
  } catch {
    return {} as T
  }
}
