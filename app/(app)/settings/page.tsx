"use client"

import Link from "next/link"
import { useAuth } from "@/contexts/auth-context"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { LayoutGrid } from "lucide-react"

export default function SettingsPage() {
  const { profile } = useAuth()

  return (
    <div className="flex flex-col gap-6 max-w-2xl mx-auto">
      <div>
        <h2 className="text-xl font-bold text-foreground">Configuracion</h2>
        <p className="text-sm text-muted-foreground">
          Administra tu perfil y planillas
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Perfil</CardTitle>
          <CardDescription>Tu informacion personal</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <div>
            <Label className="text-muted-foreground text-xs">Nombre</Label>
            <p className="text-sm font-medium text-foreground">
              {profile?.name || "Sin nombre"}
            </p>
          </div>
          <div>
            <Label className="text-muted-foreground text-xs">Email</Label>
            <p className="text-sm font-medium text-foreground">
              {profile?.email}
            </p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Planillas</CardTitle>
          <CardDescription>
            Gestiona tu planilla personal y las compartidas
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild variant="outline" className="w-full gap-2">
            <Link href="/workspaces">
              <LayoutGrid className="h-4 w-4" />
              Mis planillas
            </Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
