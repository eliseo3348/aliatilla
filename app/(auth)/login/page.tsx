"use client"

import { Suspense, useState } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { useAuth } from "@/contexts/auth-context"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { BirdIllustration } from "@/components/app/bird-illustration"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Loader2, AlertTriangle } from "lucide-react"
import { toast } from "sonner"
import { isFirebaseConfigured } from "@/lib/firebase-app"

function LoginContent() {
  const { signIn } = useAuth()
  const router = useRouter()
  const searchParams = useSearchParams()
  const redirect = searchParams.get("redirect")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [isLoading, setIsLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setIsLoading(true)
    try {
      await signIn(email, password)
      router.push(redirect ? decodeURIComponent(redirect) : "/dashboard")
    } catch (error: unknown) {
      let message = "Credenciales invalidas. Intenta nuevamente."
      if (error instanceof Error && error.message.includes("auth/configuration-not-found")) {
        message =
          "El metodo Email/Password no esta habilitado en Firebase. Ve a Firebase Console > Authentication > Sign-in method y activa Email/Password."
      }
      toast.error(message)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="flex flex-col gap-4 w-full max-w-sm">
      {!isFirebaseConfigured && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Firebase no configurado</AlertTitle>
          <AlertDescription>
            Agrega las variables de entorno de Firebase (NEXT_PUBLIC_FIREBASE_API_KEY, etc.) en la seccion Vars del sidebar para activar la autenticacion.
          </AlertDescription>
        </Alert>
      )}
    <Card className="w-full border-border/50">
      <CardHeader className="text-center">
        <div className="flex justify-center mb-2">
          <BirdIllustration variant="nest" className="h-16 w-16" />
        </div>
        <CardTitle className="text-2xl font-bold text-balance">
          Bienvenido
        </CardTitle>
        <CardDescription>
          Ingresa tu cuenta para acceder al control de gastos
        </CardDescription>
      </CardHeader>
      <form onSubmit={handleSubmit}>
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="email">Correo electronico</Label>
            <Input
              id="email"
              type="email"
              placeholder="tu@correo.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
              disabled={isLoading}
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="password">Contrasena</Label>
            <Input
              id="password"
              type="password"
              placeholder="Tu contrasena"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
              disabled={isLoading}
            />
          </div>
        </CardContent>
        <CardFooter className="flex flex-col gap-3">
          <Button type="submit" className="w-full" disabled={isLoading}>
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Ingresando...
              </>
            ) : (
              "Ingresar"
            )}
          </Button>
          <p className="text-sm text-muted-foreground text-center">
            {"No tienes cuenta? "}
            <Link
              href="/register"
              className="text-primary font-medium hover:underline"
            >
              Registrate aqui
            </Link>
          </p>
        </CardFooter>
      </form>
    </Card>
    </div>
  )
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[200px] items-center justify-center w-full max-w-sm">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      }
    >
      <LoginContent />
    </Suspense>
  )
}
