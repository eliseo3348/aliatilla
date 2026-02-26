"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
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
import { Loader2 } from "lucide-react"
import { toast } from "sonner"

export default function RegisterPage() {
  const { signUp } = useAuth()
  const router = useRouter()
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [isLoading, setIsLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (password.length < 6) {
      toast.error("La contrasena debe tener al menos 6 caracteres")
      return
    }
    setIsLoading(true)
    try {
      await signUp(email, password, name)
      toast.success("Cuenta creada exitosamente")
      router.push("/dashboard")
    } catch (error: unknown) {
      console.log("[v0] Register error:", error)
      let message = "Error al crear la cuenta"
      if (error instanceof Error) {
        if (error.message.includes("auth/configuration-not-found")) {
          message =
            "El metodo Email/Password no esta habilitado en Firebase. Ve a Firebase Console > Authentication > Sign-in method y activa Email/Password."
        } else if (error.message.includes("auth/email-already-in-use")) {
          message = "Este correo ya esta registrado. Intenta iniciar sesion."
        } else {
          message = error.message
        }
      }
      toast.error(message)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Card className="w-full max-w-sm border-border/50">
      <CardHeader className="text-center">
        <div className="flex justify-center mb-2">
          <BirdIllustration variant="flying" className="h-16 w-20" />
        </div>
        <CardTitle className="text-2xl font-bold text-balance">
          Crear cuenta
        </CardTitle>
        <CardDescription>
          Registrate para comenzar a usar tu planilla
        </CardDescription>
      </CardHeader>
      <form onSubmit={handleSubmit}>
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="name">Tu nombre</Label>
            <Input
              id="name"
              type="text"
              placeholder="Ej: Maria"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              autoComplete="given-name"
              disabled={isLoading}
            />
          </div>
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
              placeholder="Minimo 6 caracteres"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
              autoComplete="new-password"
              disabled={isLoading}
            />
          </div>
        </CardContent>
        <CardFooter className="flex flex-col gap-3">
          <Button type="submit" className="w-full" disabled={isLoading}>
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Creando cuenta...
              </>
            ) : (
              "Crear cuenta"
            )}
          </Button>
          <p className="text-sm text-muted-foreground text-center">
            {"Ya tienes cuenta? "}
            <Link
              href="/login"
              className="text-primary font-medium hover:underline"
            >
              Ingresar
            </Link>
          </p>
        </CardFooter>
      </form>
    </Card>
  )
}
