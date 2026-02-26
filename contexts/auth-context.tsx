"use client"

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  type ReactNode,
} from "react"
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut as firebaseSignOut,
  type User as FirebaseUser,
} from "firebase/auth"
import { getFirebaseAuth, isFirebaseConfigured } from "@/lib/firebase-app"
import { toast } from "sonner"

export type UserProfile = {
  id: string
  firebaseUid: string
  email: string
  name: string | null
}

type AuthContextType = {
  firebaseUser: FirebaseUser | null
  profile: UserProfile | null
  loading: boolean
  configured: boolean
  signIn: (email: string, password: string) => Promise<void>
  signUp: (email: string, password: string, name: string) => Promise<void>
  signOut: () => Promise<void>
  refreshProfile: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null)
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState(true)

  const fetchProfile = useCallback(async (fbUser: FirebaseUser) => {
    try {
      const token = await fbUser.getIdToken()
      const res = await fetch("/api/v2/profile", {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (res.ok) {
        const data = await res.json()
        setProfile(data.user)
      } else {
        setProfile(null)
      }
    } catch {
      setProfile(null)
    }
  }, [])

  useEffect(() => {
    const auth = getFirebaseAuth()
    if (!auth) {
      setLoading(false)
      return
    }
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user)
      if (user) {
        await fetchProfile(user)
      } else {
        setProfile(null)
      }
      setLoading(false)
    })
    return unsubscribe
  }, [fetchProfile])

  const signIn = async (email: string, password: string) => {
    const auth = getFirebaseAuth()
    if (!auth)
      throw new Error(
        "Firebase no esta configurado. Agrega las variables de entorno."
      )
    const cred = await signInWithEmailAndPassword(auth, email, password)
    await fetchProfile(cred.user)
  }

  const signUp = async (
    email: string,
    password: string,
    name: string
  ) => {
    const auth = getFirebaseAuth()
    if (!auth)
      throw new Error(
        "Firebase no esta configurado. Agrega las variables de entorno."
      )
    const cred = await createUserWithEmailAndPassword(auth, email, password)

    const token = await cred.user.getIdToken()
    const res = await fetch("/api/v2/signup", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        firebaseUid: cred.user.uid,
        email,
        name,
      }),
    })

    if (!res.ok) {
      const data = await res.json().catch(() => ({ error: "Error al registrar" }))
      throw new Error(data.error || "Error al registrar")
    }

    await fetchProfile(cred.user)
  }

  const signOut = async () => {
    const auth = getFirebaseAuth()
    if (auth) await firebaseSignOut(auth)
    setProfile(null)
  }

  const refreshProfile = async () => {
    if (firebaseUser) {
      await fetchProfile(firebaseUser)
    }
  }

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        profile,
        loading,
        configured: isFirebaseConfigured,
        signIn,
        signUp,
        signOut,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error("useAuth debe usarse dentro de AuthProvider")
  }
  return context
}
