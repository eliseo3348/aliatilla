// Shim: the app uses @neondatabase/serverless for DB access.
// This file + @prisma/client exist only to satisfy Turbopack's stale compiled
// chunks that still reference this module path.
import { PrismaClient } from "@prisma/client"

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

export const prisma = globalForPrisma.prisma ?? new PrismaClient()

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma

export default prisma
