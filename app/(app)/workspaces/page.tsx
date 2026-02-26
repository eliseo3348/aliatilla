"use client"

import { useEffect, useState } from "react"
import { useAppContext } from "@/contexts/app-context"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import { fetchWithAuth, parseJsonResponse } from "@/lib/fetch-with-auth"
import { User, Users, Plus, Archive, Loader2, UserPlus, ChevronsUpDown } from "lucide-react"
import { toast } from "sonner"
import Link from "next/link"
import { useRouter } from "next/navigation"
import type { Workspace } from "@/contexts/app-context"

export default function WorkspacesPage() {
  const { workspaces, setWorkspaces, archivedWorkspaces, setArchivedWorkspaces } = useAppContext()
  const [loading, setLoading] = useState(true)
  const [archivedLoading, setArchivedLoading] = useState(false)
  const [creating, setCreating] = useState(false)
  const [newName, setNewName] = useState("")
  const [showCreate, setShowCreate] = useState(false)
  const [membersByWorkspaceId, setMembersByWorkspaceId] = useState<Record<string, number>>({})
  const [inviteDialogWorkspaceId, setInviteDialogWorkspaceId] = useState<string | null>(null)
  const [inviteSelectedUser, setInviteSelectedUser] = useState<{ id: string; email: string; name: string | null } | null>(null)
  const [inviteLoading, setInviteLoading] = useState(false)
  const [inviteUserSearch, setInviteUserSearch] = useState("")
  const [inviteUserList, setInviteUserList] = useState<{ id: string; email: string; name: string | null }[]>([])
  const [inviteUserListLoading, setInviteUserListLoading] = useState(false)
  const [inviteComboboxOpen, setInviteComboboxOpen] = useState(false)

  useEffect(() => {
    fetchWithAuth("/api/workspaces")
      .then(async (r) => {
        const data = await parseJsonResponse<{ workspaces?: unknown[]; error?: string }>(r)
        if (!r.ok) throw new Error(data.error || "Error al cargar planillas")
        return data
      })
      .then((data) => {
        if (data?.workspaces && Array.isArray(data.workspaces)) {
          setWorkspaces(
            data.workspaces.map((w: { id: string; name: string; type: string; archivedAt: string | null; createdAt: string; updatedAt: string }) => ({
              id: w.id,
              name: w.name,
              type: w.type as "PERSONAL" | "SHARED",
              archivedAt: w.archivedAt,
              createdAt: w.createdAt,
              updatedAt: w.updatedAt,
            }))
          )
        }
      })
      .catch((err) => toast.error(err instanceof Error ? err.message : "Error al cargar planillas"))
      .finally(() => setLoading(false))
  }, [setWorkspaces])

  useEffect(() => {
    if (!inviteDialogWorkspaceId || !inviteComboboxOpen) return
    setInviteUserListLoading(true)
    const params = new URLSearchParams()
    if (inviteUserSearch.trim()) params.set("search", inviteUserSearch.trim())
    params.set("workspaceId", inviteDialogWorkspaceId)
    fetchWithAuth(`/api/users?${params}`)
      .then((r) => parseJsonResponse<{ users?: { id: string; email: string; name: string | null }[] }>(r))
      .then((data) => {
        setInviteUserList(Array.isArray(data?.users) ? data.users : [])
      })
      .catch(() => setInviteUserList([]))
      .finally(() => setInviteUserListLoading(false))
  }, [inviteDialogWorkspaceId, inviteComboboxOpen, inviteUserSearch])

  useEffect(() => {
    const shared = workspaces.filter((w) => w.type === "SHARED")
    shared.forEach((w) => {
      fetchWithAuth(`/api/workspaces/${w.id}/members`)
        .then((r) => parseJsonResponse<{ members?: unknown[] }>(r))
        .then((data) => {
          const count = Array.isArray(data?.members) ? data.members.length : 0
          setMembersByWorkspaceId((prev) => ({ ...prev, [w.id]: count }))
        })
        .catch(() => {})
    })
  }, [workspaces])

  function loadArchived() {
    setArchivedLoading(true)
    fetchWithAuth("/api/workspaces?archived=true")
      .then((r) => parseJsonResponse<{ workspaces?: unknown[] }>(r))
      .then((data) => {
        if (data?.workspaces && Array.isArray(data.workspaces)) {
          setArchivedWorkspaces(
            data.workspaces.map((w: { id: string; name: string; type: string; archivedAt: string | null; createdAt: string; updatedAt: string }) => ({
              id: w.id,
              name: w.name,
              type: w.type as "PERSONAL" | "SHARED",
              archivedAt: w.archivedAt,
              createdAt: w.createdAt,
              updatedAt: w.updatedAt,
            }))
          )
        }
      })
      .catch(() => toast.error("Error al cargar archivadas"))
      .finally(() => setArchivedLoading(false))
  }

  function handleCreateShared() {
    const name = newName.trim()
    if (!name) {
      toast.error("Escribe un nombre para la planilla")
      return
    }
    setCreating(true)
    fetchWithAuth("/api/workspaces", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    })
      .then(async (r) => {
        const data = await parseJsonResponse<{ workspace?: unknown; error?: string }>(r)
        if (!r.ok) throw new Error(data.error || "Error al crear planilla")
        return data
      })
      .then((data) => {
        if (data?.workspace) {
          const w = data.workspace
          setWorkspaces((prev) => [
            ...prev,
            {
              id: w.id,
              name: w.name,
              type: "SHARED",
              archivedAt: w.archivedAt,
              createdAt: w.createdAt,
              updatedAt: w.updatedAt,
            },
          ])
          setNewName("")
          setShowCreate(false)
          toast.success("Planilla compartida creada")
        }
      })
      .catch((err) => toast.error(err instanceof Error ? err.message : "Error al crear"))
      .finally(() => setCreating(false))
  }

  function handleOpenInvite(workspaceId: string) {
    setInviteDialogWorkspaceId(workspaceId)
    setInviteSelectedUser(null)
    setInviteUserSearch("")
    setInviteUserList([])
    setInviteComboboxOpen(false)
  }

  function handleCloseInvite() {
    const wid = inviteDialogWorkspaceId
    setInviteDialogWorkspaceId(null)
    setInviteSelectedUser(null)
    setInviteUserSearch("")
    setInviteUserList([])
    setInviteComboboxOpen(false)
    if (wid) {
      fetchWithAuth(`/api/workspaces/${wid}/members`)
        .then((r) => parseJsonResponse<{ members?: unknown[] }>(r))
        .then((data) => {
          const count = Array.isArray(data?.members) ? data.members.length : 0
          setMembersByWorkspaceId((prev) => ({ ...prev, [wid]: count }))
        })
        .catch(() => {})
    }
  }

  function handleAddMember() {
    if (!inviteDialogWorkspaceId || !inviteSelectedUser?.id) {
      toast.error("Selecciona un usuario de la plataforma")
      return
    }
    setInviteLoading(true)
    fetchWithAuth(`/api/workspaces/${inviteDialogWorkspaceId}/members`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: inviteSelectedUser.id }),
    })
      .then(async (r) => {
        const data = await parseJsonResponse<{ error?: string }>(r)
        if (!r.ok) throw new Error(data.error || "Error al agregar")
        return data
      })
      .then(() => {
        const wid = inviteDialogWorkspaceId
        toast.success("Usuario agregado a la planilla. Ya verá la planilla en Mis planillas.")
        handleCloseInvite()
        if (wid) {
          fetchWithAuth(`/api/workspaces/${wid}/members`)
            .then((res) => parseJsonResponse<{ members?: unknown[] }>(res))
            .then((data) => {
              const count = Array.isArray(data?.members) ? data.members.length : 0
              setMembersByWorkspaceId((prev) => ({ ...prev, [wid]: count }))
            })
            .catch(() => {})
        }
      })
      .catch((err) => {
        toast.error(err instanceof Error ? err.message : "Error al agregar")
      })
      .finally(() => setInviteLoading(false))
  }

  if (loading) {
    return (
      <div className="flex min-h-[200px] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6 max-w-2xl mx-auto">
      <div>
        <h2 className="text-xl font-bold text-foreground">Mis planillas</h2>
        <p className="text-sm text-muted-foreground">
          Gestiona tu planilla personal y las compartidas
        </p>
      </div>

      <Tabs defaultValue="active" className="w-full">
        <TabsList>
          <TabsTrigger value="active">Activas</TabsTrigger>
          <TabsTrigger value="archived" onClick={loadArchived}>
            Archivadas
          </TabsTrigger>
        </TabsList>
        <TabsContent value="active" className="space-y-4 mt-4">
          {!showCreate ? (
            <Button onClick={() => setShowCreate(true)} variant="outline" className="w-full">
              <Plus className="mr-2 h-4 w-4" />
              Crear planilla compartida
            </Button>
          ) : (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Nueva planilla compartida</CardTitle>
                <CardDescription>
                  Nombre para la planilla (max 2 miembros)
                </CardDescription>
              </CardHeader>
              <CardContent className="flex gap-2">
                <input
                  type="text"
                  className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  placeholder="Ej: Viaje 2025"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  disabled={creating}
                />
                <Button onClick={handleCreateShared} disabled={creating || !newName.trim()}>
                  {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : "Crear"}
                </Button>
                <Button variant="ghost" onClick={() => { setShowCreate(false); setNewName("") }} disabled={creating}>
                  Cancelar
                </Button>
              </CardContent>
            </Card>
          )}

          <div className="space-y-2">
            {workspaces.map((w) => (
              <WorkspaceCard
                key={w.id}
                workspace={w}
                membersCount={membersByWorkspaceId[w.id]}
                onInviteClick={() => handleOpenInvite(w.id)}
              />
            ))}
            {workspaces.length === 0 && (
              <p className="text-sm text-muted-foreground py-4">No hay planillas activas.</p>
            )}
          </div>
        </TabsContent>

        <Dialog open={!!inviteDialogWorkspaceId} onOpenChange={(open) => !open && handleCloseInvite()}>
          <DialogContent className="max-w-sm">
            <DialogHeader>
              <DialogTitle>Agregar a la planilla</DialogTitle>
              <DialogDescription>
                Agrega un usuario de la plataforma. La planilla le aparecerá en Mis planillas. Máximo 2 miembros.
              </DialogDescription>
            </DialogHeader>
            <div className="flex flex-col gap-4 py-2">
              <div className="flex flex-col gap-2">
                <Label>Usuario a invitar</Label>
                <Popover open={inviteComboboxOpen} onOpenChange={setInviteComboboxOpen}>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      role="combobox"
                      aria-expanded={inviteComboboxOpen}
                      className="w-full justify-between font-normal"
                      disabled={inviteLoading}
                    >
                      {inviteSelectedUser ? (
                        <span className="truncate">
                          {inviteSelectedUser.name || inviteSelectedUser.email}
                          {inviteSelectedUser.name && (
                            <span className="text-muted-foreground ml-1">({inviteSelectedUser.email})</span>
                          )}
                        </span>
                      ) : (
                        "Buscar usuario en la plataforma..."
                      )}
                      <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0" align="start">
                    <Command shouldFilter={false}>
                      <CommandInput
                        placeholder="Buscar por nombre o email..."
                        value={inviteUserSearch}
                        onValueChange={setInviteUserSearch}
                      />
                      <CommandList>
                        {inviteUserListLoading ? (
                          <div className="py-6 text-center text-sm text-muted-foreground">
                            Cargando...
                          </div>
                        ) : (
                          <>
                            <CommandEmpty>Ningún usuario encontrado.</CommandEmpty>
                            <CommandGroup>
                              {inviteUserList.map((u) => (
                                <CommandItem
                                  key={u.id}
                                  value={u.id}
                                  onSelect={() => {
                                    setInviteSelectedUser(u)
                                    setInviteComboboxOpen(false)
                                  }}
                                >
                                  <span className="truncate">
                                    {u.name || u.email}
                                    {u.name && (
                                      <span className="text-muted-foreground ml-1 text-xs">({u.email})</span>
                                    )}
                                  </span>
                                </CommandItem>
                              ))}
                            </CommandGroup>
                          </>
                        )}
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
              </div>
              <Button onClick={handleAddMember} disabled={inviteLoading || !inviteSelectedUser}>
                {inviteLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Agregando...
                  </>
                ) : (
                  "Agregar a la planilla"
                )}
              </Button>
            </div>
            <DialogFooter>
              <Button variant="ghost" onClick={handleCloseInvite}>
                Cerrar
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
        <TabsContent value="archived" className="mt-4">
          {archivedLoading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : (
            <div className="space-y-2">
              {archivedWorkspaces.map((w) => (
                <WorkspaceCard key={w.id} workspace={w} archived />
              ))}
              {archivedWorkspaces.length === 0 && !archivedLoading && (
                <p className="text-sm text-muted-foreground py-4">No hay planillas archivadas.</p>
              )}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}

function WorkspaceCard({
  workspace,
  archived,
  membersCount,
  onInviteClick,
}: {
  workspace: Workspace
  archived?: boolean
  membersCount?: number
  onInviteClick?: () => void
}) {
  const router = useRouter()
  const { setSelectedWorkspace, setActiveWorkspaceId } = useAppContext()
  const isShared = workspace.type === "SHARED"
  const showInvite = isShared && !archived && (membersCount ?? 0) < 2

  const handleActiveClick = (e: React.MouseEvent) => {
    if (archived) return
    e.preventDefault()
    setSelectedWorkspace(workspace)
    setActiveWorkspaceId(workspace.id)
    router.push("/dashboard")
  }

  const handleInviteClick = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    onInviteClick?.()
  }

  return (
    <Link href={archived ? "#" : "/dashboard"} onClick={handleActiveClick}>
      <Card className={archived ? "opacity-75" : ""}>
        <CardContent className="flex items-center gap-3 py-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted">
            {workspace.type === "PERSONAL" ? (
              <User className="h-5 w-5 text-muted-foreground" />
            ) : (
              <Users className="h-5 w-5 text-muted-foreground" />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-medium text-foreground truncate">{workspace.name}</p>
            <p className="text-xs text-muted-foreground">
              {workspace.type === "PERSONAL" ? "Personal" : "Compartida"}
              {isShared && !archived && membersCount != null && ` · ${membersCount} ${membersCount === 1 ? "miembro" : "miembros"}`}
              {archived && " · Archivada"}
            </p>
          </div>
          {showInvite && (
            <Button
              size="sm"
              variant="outline"
              className="shrink-0"
              onClick={handleInviteClick}
              onMouseDown={(e) => e.preventDefault()}
            >
              <UserPlus className="h-4 w-4 mr-1" />
              Invitar
            </Button>
          )}
          {archived && <Archive className="h-4 w-4 text-muted-foreground" />}
        </CardContent>
      </Card>
    </Link>
  )
}
