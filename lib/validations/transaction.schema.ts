import { z } from "zod"

export const createTransactionSchema = z
  .object({
    workspaceId: z.string().min(1),
    date: z.string().min(1, "Fecha es requerida"),
    type: z.enum(["CONTRIBUTION", "EXPENSE"]),
    amountInt: z.number().int().positive("Monto debe ser mayor a 0"),
    note: z.string().max(255).optional(),
    paidByUserId: z.string().optional(),
    paidByFundId: z.string().optional(),
    fundId: z.string().optional(),
    splitMode: z.enum(["DEFAULT", "CUSTOM"]).default("DEFAULT"),
    splitUserA: z.number().int().min(0).max(100).optional(),
    splitUserB: z.number().int().min(0).max(100).optional(),
  })
  .refine(
    (data) => {
      if (data.type === "EXPENSE") {
        return Boolean(data.paidByUserId) || Boolean(data.paidByFundId)
      }
      return true
    },
    { message: "Un gasto debe indicar quien lo pago (usuario o fondo)" }
  )
  .refine(
    (data) => {
      if (data.type === "EXPENSE") {
        return !(data.paidByUserId && data.paidByFundId)
      }
      return true
    },
    { message: "Solo puede pagar un usuario O un fondo, no ambos" }
  )
  .refine(
    (data) => {
      if (data.type === "CONTRIBUTION") {
        return Boolean(data.paidByUserId) && Boolean(data.fundId)
      }
      return true
    },
    { message: "Un aporte debe indicar quien aporta y a que fondo" }
  )
  .refine(
    (data) => {
      if (data.splitMode === "CUSTOM") {
        if (data.splitUserA == null || data.splitUserB == null) return false
        return data.splitUserA + data.splitUserB === 100
      }
      return true
    },
    { message: "Los porcentajes personalizados deben sumar 100" }
  )

export const updateTransactionSchema = z.object({
  date: z.string().optional(),
  amountInt: z.number().int().positive().optional(),
  note: z.string().max(255).optional(),
  paidByUserId: z.string().nullable().optional(),
  paidByFundId: z.string().nullable().optional(),
  fundId: z.string().nullable().optional(),
  splitMode: z.enum(["DEFAULT", "CUSTOM"]).optional(),
  splitUserA: z.number().int().min(0).max(100).optional(),
  splitUserB: z.number().int().min(0).max(100).optional(),
})

export type CreateTransactionInput = z.infer<typeof createTransactionSchema>
export type UpdateTransactionInput = z.infer<typeof updateTransactionSchema>
