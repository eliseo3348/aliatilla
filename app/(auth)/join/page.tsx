"use client"

import { Suspense, useEffect, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import Link from "next/link"
import { useAuth } from "@/contexts/auth-context"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { fetchWithAuth } from "@/lib/fetch-with-auth"
import { Loader2, Link2 } from "lucide-react"
import { toast } from "sonner"

function JoinContent() {
  const searchParams = useSearchParams()
  const token = searchParams.get("token")
  const { profile, loading: authLoading } = useAuth()
  const router = useRouter()
  const [joining, setJoining] = useState(false)

  useEffect(() => {
    if (authLoading) return
    if (!token) return
    if (!profile) {
      const redirect = `/join?token=${encodeURIComponent(token)}`
      router.replace(`/login?redirect=${encodeURIComponent(redirect)}`)
      return
    }
  }, [authLoading, profile, token, router])

  async function handleJoin() {
    if (!token) return
    setJoining(true)
    try {
      const res = await fetchWithAuth("/api/workspaces/accept-invite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        toast.error(data.error || "Invitación no válida o expirada")
        return
      }
      toast.success("Te uniste a la planilla")
      router.push("/workspaces")
    } catch {
      toast.error("Error al aceptar la invitación")
    } finally {
      setJoining(false)
    }
  }

  if (!token) {
    return (
      <Card className="w-full max-w-sm border-border/50">
        <CardHeader>
          <CardTitle>Enlace inválido</CardTitle>
          <CardDescription>
            Este enlace de invitación no tiene un token válido. Pide que te reenvíen el enlace.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild variant="outline" className="w-full">
            <Link href="/login">Ir a iniciar sesión</Link>
          </Button>
        </CardContent>
      </Card>
    )
  }

  if (authLoading || !profile) {
    return (
      <div className="flex min-h-[200px] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <Card className="w-full max-w-sm border-border/50">
      <CardHeader>
        <div className="flex justify-center mb-2">
          <Link2 className="h-12 w-12 text-primary" />
        </div>
        <CardTitle className="text-xl text-center">Unirse a una planilla</CardTitle>
        <CardDescription className="text-center">
          Has sido invitado a una planilla compartida. Al aceptar, podrás ver y editar junto con el
          otro miembro.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <Button onClick={handleJoin} disabled={joining} className="w-full">
          {joining ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Uniendo...
            </>
          ) : (
            "Unirme a la planilla"
          )}
        </Button>
        <Button asChild variant="ghost" className="w-full">
          <Link href="/dashboard">Cancelar</Link>
        </Button>
      </CardContent>
    </Card>
  )
}

export default function JoinPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[200px] items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      }
    >
      <JoinContent />
    </Suspense>
  )
}
