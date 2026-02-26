"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/contexts/auth-context"
import { Loader2 } from "lucide-react"

export default function Home() {
  const { profile, loading, configured } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (loading) return
    if (!configured || !profile) {
      router.replace("/login")
    } else {
      router.replace("/dashboard")
    }
  }, [profile, loading, configured, router])

  return (
    <div className="flex min-h-dvh items-center justify-center bg-background">
      <Loader2 className="h-8 w-8 animate-spin text-primary" />
    </div>
  )
}
