"use client"

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useAppContext } from "@/contexts/app-context"
import { Users, User } from "lucide-react"

export function WorkspaceSwitcher() {
  const { workspaces, selectedWorkspace, setSelectedWorkspace, setActiveWorkspaceId } =
    useAppContext()

  if (workspaces.length === 0) {
    return (
      <span className="text-sm text-muted-foreground">Sin planillas</span>
    )
  }

  return (
    <Select
      value={selectedWorkspace?.id ?? ""}
      onValueChange={(val) => {
        const workspace = workspaces.find((w) => w.id === val)
        if (workspace) {
          setSelectedWorkspace(workspace)
          setActiveWorkspaceId(workspace.id)
        }
      }}
    >
      <SelectTrigger className="w-[180px] h-8 text-sm">
        <SelectValue placeholder="Seleccionar planilla" />
      </SelectTrigger>
      <SelectContent>
        {workspaces.map((workspace) => (
          <SelectItem key={workspace.id} value={workspace.id}>
            <span className="flex items-center gap-2">
              {workspace.type === "PERSONAL" ? (
                <User className="h-3.5 w-3.5 text-muted-foreground" />
              ) : (
                <Users className="h-3.5 w-3.5 text-muted-foreground" />
              )}
              {workspace.name}
            </span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
