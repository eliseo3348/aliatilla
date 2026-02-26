"use client"

import { useState, useEffect, useCallback } from "react"
import { useAppContext } from "@/contexts/app-context"
import { EmptyState } from "@/components/app/bird-illustration"
import { FAB } from "@/components/app/fab"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Wallet, Trash2, Pencil, Loader2 } from "lucide-react"
import { formatCLP } from "@/lib/format"
import { toast } from "sonner"
import { fetchWithAuth } from "@/lib/fetch-with-auth"

type Fund = {
  id: string
  name: string
  workspaceId: string
  balance: number
}

async function fetchFunds(workspaceId: string): Promise<Fund[]> {
  const res = await fetchWithAuth(`/api/funds?workspaceId=${workspaceId}`)
  const data = await res.json()
  const list = Array.isArray(data.funds) ? data.funds : []
  return list.map((f: { id: string; name: string; workspace_id: string; balance?: number }) => ({
    id: f.id,
    name: f.name,
    workspaceId: f.workspace_id,
    balance: f.balance ?? 0,
  }))
}

export default function FundsPage() {
  const { selectedWorkspace } = useAppContext()
  const [funds, setFunds] = useState<Fund[]>([])
  const [loading, setLoading] = useState(true)
  const [showCreate, setShowCreate] = useState(false)
  const [newFundName, setNewFundName] = useState("")
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [editFund, setEditFund] = useState<Fund | null>(null)
  const [editName, setEditName] = useState("")
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    if (!selectedWorkspace) {
      setFunds([])
      setLoading(false)
      return
    }
    setLoading(true)
    try {
      const list = await fetchFunds(selectedWorkspace.id)
      setFunds(list)
    } catch {
      setFunds([])
    } finally {
      setLoading(false)
    }
  }, [selectedWorkspace?.id])

  useEffect(() => {
    load()
  }, [load])

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    if (!selectedWorkspace || !newFundName.trim()) return
    setSaving(true)
    try {
      const res = await fetchWithAuth("/api/funds", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workspaceId: selectedWorkspace.id,
          name: newFundName.trim(),
        }),
      })
      if (!res.ok) throw new Error("Error al crear")
      const data = await res.json()
      setFunds((prev) => [
        ...prev,
        {
          id: data.fund.id,
          name: data.fund.name,
          workspaceId: data.fund.workspace_id ?? selectedWorkspace.id,
          balance: 0,
        },
      ])
      setShowCreate(false)
      setNewFundName("")
      toast.success("Fondo creado")
    } catch {
      toast.error("Error al crear el fondo")
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete() {
    if (!deleteId) return
    setSaving(true)
    try {
      const res = await fetchWithAuth(`/api/funds/${deleteId}`, { method: "DELETE" })
      if (!res.ok) throw new Error("Error al eliminar")
      setFunds((prev) => prev.filter((f) => f.id !== deleteId))
      setDeleteId(null)
      toast.success("Fondo eliminado")
    } catch {
      toast.error("Error al eliminar")
    } finally {
      setSaving(false)
    }
  }

  async function handleEdit(e: React.FormEvent) {
    e.preventDefault()
    if (!editFund) return
    setSaving(true)
    try {
      const res = await fetchWithAuth(`/api/funds/${editFund.id}`, {
        method: "PATCH",
        body: JSON.stringify({ name: editName }),
      })
      if (!res.ok) throw new Error("Error al actualizar")
      setFunds((prev) =>
        prev.map((f) => (f.id === editFund.id ? { ...f, name: editName } : f))
      )
      setEditFund(null)
      toast.success("Fondo actualizado")
    } catch {
      toast.error("Error al actualizar")
    } finally {
      setSaving(false)
    }
  }

  if (!selectedWorkspace) {
    return (
      <EmptyState
        variant="nest"
        title="Sin planilla seleccionada"
        description="Selecciona una planilla para ver los fondos."
      />
    )
  }

  if (loading) {
    return (
      <div className="flex min-h-[200px] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4 max-w-2xl mx-auto">
      <div>
        <h2 className="text-xl font-bold text-foreground">Fondos</h2>
        <p className="text-sm text-muted-foreground">
          Fondos de {selectedWorkspace.name}
        </p>
      </div>

      {funds.length === 0 ? (
        <EmptyState
          variant="flying"
          title="Sin fondos"
          description="Crea un fondo para organizar tus aportes y gastos."
        />
      ) : (
        <div className="flex flex-col gap-3">
          {funds.map((fund) => (
            <Card key={fund.id}>
              <CardContent className="flex items-center gap-3 p-4">
                <div className="flex items-center justify-center h-10 w-10 rounded-lg bg-accent/50">
                  <Wallet className="h-5 w-5 text-foreground" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground">
                    {fund.name}
                  </p>
                  <p
                    className={`text-lg font-bold ${
                      fund.balance >= 0 ? "text-primary" : "text-destructive"
                    }`}
                  >
                    {formatCLP(fund.balance)}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => {
                      setEditFund(fund)
                      setEditName(fund.name)
                    }}
                  >
                    <Pencil className="h-4 w-4" />
                    <span className="sr-only">Editar</span>
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-destructive hover:text-destructive"
                    onClick={() => setDeleteId(fund.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                    <span className="sr-only">Eliminar</span>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <FAB onClick={() => setShowCreate(true)} label="Crear fondo" />

      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Nuevo fondo</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate} className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="fund-name">Nombre del fondo</Label>
              <Input
                id="fund-name"
                placeholder="Ej: Arriendo, Servicios"
                value={newFundName}
                onChange={(e) => setNewFundName(e.target.value)}
                required
              />
            </div>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                className="flex-1"
                onClick={() => setShowCreate(false)}
                disabled={saving}
              >
                Cancelar
              </Button>
              <Button type="submit" className="flex-1" disabled={saving}>
                {saving ? "Creando..." : "Crear"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={!!editFund} onOpenChange={() => setEditFund(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Editar fondo</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleEdit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="edit-fund-name">Nombre del fondo</Label>
              <Input
                id="edit-fund-name"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                required
              />
            </div>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                className="flex-1"
                onClick={() => setEditFund(null)}
                disabled={saving}
              >
                Cancelar
              </Button>
              <Button type="submit" className="flex-1" disabled={saving}>
                {saving ? "Guardando..." : "Guardar"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Eliminar fondo</AlertDialogTitle>
            <AlertDialogDescription>
              Se eliminara el fondo y todos los movimientos asociados. Esta
              accion no se puede deshacer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={saving}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={saving}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {saving ? "Eliminando..." : "Eliminar"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
