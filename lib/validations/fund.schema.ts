import { z } from "zod"

export const createFundSchema = z.object({
  workspaceId: z.string().min(1),
  name: z.string().min(1, "Nombre es requerido").max(100),
})

export const updateFundSchema = z.object({
  name: z.string().min(1).max(100).optional(),
})

export type CreateFundInput = z.infer<typeof createFundSchema>
export type UpdateFundInput = z.infer<typeof updateFundSchema>
