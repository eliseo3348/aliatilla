import { NextRequest, NextResponse } from "next/server"
import {
  getCurrentUser,
  unauthorizedResponse,
  badRequestResponse,
} from "@/lib/api-auth"
import {
  getWorkspacesByUserId,
  ensurePersonalWorkspace,
  createSharedWorkspace,
  countWorkspacesByUserId,
} from "@/lib/services/workspace.service"

const MAX_WORKSPACES = 100

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser(request)
    if (!user) return unauthorizedResponse()

    const { searchParams } = new URL(request.url)
    const archived = searchParams.get("archived") === "true"

    let workspaces = await getWorkspacesByUserId(user.id, { archived })
    if (!archived) {
      const personal = await ensurePersonalWorkspace(user.id)
      if (personal) {
        const hasPersonal = workspaces.some((w) => w.id === personal.id)
        if (!hasPersonal) workspaces = [personal, ...workspaces]
      }
      if (workspaces.length > MAX_WORKSPACES) {
        return NextResponse.json(
          { error: "Límite de planillas alcanzado (100)" },
          { status: 400 }
        )
      }
      workspaces = await getWorkspacesByUserId(user.id, { archived: false })
    }

    const list = workspaces.map((w) => ({
      id: w.id,
      name: w.name,
      type: w.type,
      archivedAt: w.archived_at,
      createdAt: w.created_at,
      updatedAt: w.updated_at,
    }))
    return NextResponse.json({ workspaces: list })
  } catch (err) {
    console.error("[GET /api/workspaces]", err)
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Error al cargar planillas" },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser(request)
    if (!user) return unauthorizedResponse()

    const count = await countWorkspacesByUserId(user.id)
    if (count >= MAX_WORKSPACES) {
      return badRequestResponse("Límite de planillas alcanzado (100)")
    }

    let body: { name?: string }
    try {
      body = await request.json()
    } catch {
      return badRequestResponse("Cuerpo inválido")
    }
    const name = typeof body.name === "string" ? body.name.trim() : ""
    if (!name) return badRequestResponse("name es requerido")

    const workspace = await createSharedWorkspace(user.id, name)
    if (!workspace) {
      return NextResponse.json(
        { error: "No se pudo crear la planilla" },
        { status: 500 }
      )
    }
    return NextResponse.json(
      {
        workspace: {
          id: workspace.id,
          name: workspace.name,
          type: workspace.type,
          archivedAt: workspace.archived_at,
          createdAt: workspace.created_at,
          updatedAt: workspace.updated_at,
        },
      },
      { status: 201 }
    )
  } catch (err) {
    console.error("[POST /api/workspaces]", err)
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Error al crear planilla" },
      { status: 500 }
    )
  }
}
