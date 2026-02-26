"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/contexts/auth-context"
import { AppProvider, useAppContext, getStoredActiveWorkspaceId } from "@/contexts/app-context"
import { AppHeader } from "@/components/app/header"
import { BottomNav } from "@/components/app/bottom-nav"
import { SidebarNav } from "@/components/app/sidebar-nav"
import { fetchWithAuth, parseJsonResponse } from "@/lib/fetch-with-auth"
import { Loader2 } from "lucide-react"
import type { Workspace, WorkspaceMember } from "@/contexts/app-context"

function AppShellContent({ children }: { children: React.ReactNode }) {
  const { profile, loading } = useAuth()
  const router = useRouter()
  const {
    setWorkspaces,
    setSelectedWorkspace,
    workspaces,
    selectedWorkspace,
    setMembers,
    setActiveWorkspaceId,
  } = useAppContext()

  useEffect(() => {
    if (loading) return
    if (!profile) {
      router.replace("/login")
    }
  }, [profile, loading, router])

  useEffect(() => {
    if (!profile) return

    fetchWithAuth("/api/workspaces")
      .then(async (r) => {
        const data = await parseJsonResponse<{ workspaces?: unknown[] }>(r)
        if (!r.ok) throw new Error((data as { error?: string }).error || "Error al cargar planillas")
        return data
      })
      .then((data) => {
        if (data?.workspaces && Array.isArray(data.workspaces)) {
          const list: Workspace[] = (data.workspaces as Array<{
            id: string
            name: string
            type: string
            archivedAt: string | null
            createdAt: string
            updatedAt: string
          }>).map((w) => ({
            id: w.id,
            name: w.name,
            type: w.type as "PERSONAL" | "SHARED",
            archivedAt: w.archivedAt,
            createdAt: w.createdAt,
            updatedAt: w.updatedAt,
          }))
          setWorkspaces(list)
        }
      })
      .catch(() => {})
  }, [profile, setWorkspaces])

  useEffect(() => {
    if (workspaces.length === 0) return

    const storedId = getStoredActiveWorkspaceId()
    const stored = storedId ? workspaces.find((w) => w.id === storedId) : null
    const defaultWorkspace = stored || workspaces[0]

    setSelectedWorkspace((prev) => {
      if (prev && workspaces.some((w) => w.id === prev.id)) return prev
      return defaultWorkspace
    })
    if (defaultWorkspace) setActiveWorkspaceId(defaultWorkspace.id)
  }, [workspaces, setSelectedWorkspace, setActiveWorkspaceId])

  useEffect(() => {
    if (!selectedWorkspace) return
    fetchWithAuth(`/api/workspaces/${selectedWorkspace.id}/members`)
      .then((r) => parseJsonResponse<{ members?: unknown[] }>(r))
      .then((data) => {
        if (data?.members && Array.isArray(data.members)) {
          const list: WorkspaceMember[] = (data.members as Array<{
            id: string
            workspaceId: string
            userId: string
            createdAt: string
            user: { id: string; name: string | null; email: string }
          }>).map((m) => ({
            id: m.id,
            workspaceId: m.workspaceId,
            userId: m.userId,
            createdAt: m.createdAt,
            user: m.user,
          }))
          setMembers(list)
        }
      })
      .catch(() => setMembers([]))
  }, [selectedWorkspace?.id, setMembers])

  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  if (!profile) return null

  return (
    <div className="flex flex-col min-h-dvh bg-background">
      <AppHeader />
      <div className="flex flex-1">
        <SidebarNav />
        <main className="flex-1 pb-20 sm:pb-4 px-4 py-4 overflow-auto">
          {children}
        </main>
      </div>
      <BottomNav />
    </div>
  )
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <AppProvider>
      <AppShellContent>{children}</AppShellContent>
    </AppProvider>
  )
}
