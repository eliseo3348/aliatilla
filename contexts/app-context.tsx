"use client"

import {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
  type ReactNode,
  type Dispatch,
  type SetStateAction,
} from "react"
import { getCurrentMonthYear } from "@/lib/format"

const ACTIVE_WORKSPACE_KEY = "activeWorkspaceId"

export type Workspace = {
  id: string
  name: string
  type: "PERSONAL" | "SHARED"
  archivedAt: string | null
  createdAt: string
  updatedAt: string
}

export type WorkspaceMember = {
  id: string
  workspaceId: string
  userId: string
  createdAt: string
  user: { id: string; name: string | null; email: string }
}

type AppContextType = {
  workspaces: Workspace[]
  setWorkspaces: Dispatch<SetStateAction<Workspace[]>>
  archivedWorkspaces: Workspace[]
  setArchivedWorkspaces: Dispatch<SetStateAction<Workspace[]>>
  selectedWorkspace: Workspace | null
  setSelectedWorkspace: Dispatch<SetStateAction<Workspace | null>>
  members: WorkspaceMember[]
  setMembers: Dispatch<SetStateAction<WorkspaceMember[]>>
  month: number
  year: number
  setMonth: Dispatch<SetStateAction<number>>
  setYear: Dispatch<SetStateAction<number>>
  goToPreviousMonth: () => void
  goToNextMonth: () => void
  setActiveWorkspaceId: (id: string) => void
}

const AppContext = createContext<AppContextType | null>(null)

export function AppProvider({ children }: { children: ReactNode }) {
  const { month: currentMonth, year: currentYear } = getCurrentMonthYear()
  const [workspaces, setWorkspaces] = useState<Workspace[]>([])
  const [archivedWorkspaces, setArchivedWorkspaces] = useState<Workspace[]>([])
  const [selectedWorkspace, setSelectedWorkspace] = useState<Workspace | null>(null)
  const [members, setMembers] = useState<WorkspaceMember[]>([])
  const [month, setMonth] = useState(currentMonth)
  const [year, setYear] = useState(currentYear)

  const setActiveWorkspaceId = useCallback((id: string) => {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(ACTIVE_WORKSPACE_KEY, id)
    }
  }, [])

  const goToPreviousMonth = useCallback(() => {
    setMonth((prev) => {
      if (prev === 1) {
        setYear((y) => y - 1)
        return 12
      }
      return prev - 1
    })
  }, [])

  const goToNextMonth = useCallback(() => {
    setMonth((prev) => {
      if (prev === 12) {
        setYear((y) => y + 1)
        return 1
      }
      return prev + 1
    })
  }, [])

  return (
    <AppContext.Provider
      value={{
        workspaces,
        setWorkspaces,
        archivedWorkspaces,
        setArchivedWorkspaces,
        selectedWorkspace,
        setSelectedWorkspace,
        members,
        setMembers,
        month,
        year,
        setMonth,
        setYear,
        goToPreviousMonth,
        goToNextMonth,
        setActiveWorkspaceId,
      }}
    >
      {children}
    </AppContext.Provider>
  )
}

export function useAppContext() {
  const context = useContext(AppContext)
  if (!context) {
    throw new Error("useAppContext debe usarse dentro de AppProvider")
  }
  return context
}

export function getStoredActiveWorkspaceId(): string | null {
  if (typeof window === "undefined") return null
  return window.localStorage.getItem(ACTIVE_WORKSPACE_KEY)
}
