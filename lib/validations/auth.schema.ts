import { z } from "zod"

export const registerSchema = z.object({
  firebaseUid: z.string().min(1),
  email: z.string().email("Email invalido"),
  name: z.string().min(1, "Nombre es requerido").max(100),
  householdName: z.string().min(1, "Nombre del hogar es requerido").max(100),
})

export type RegisterInput = z.infer<typeof registerSchema>
