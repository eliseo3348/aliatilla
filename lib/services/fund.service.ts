import { getDb } from "@/lib/db/client"
import cuid from "cuid"

export async function getFundsByWorkspace(workspaceId: string) {
  const sql = getDb()
  if (!sql) return []

  return sql`
    SELECT * FROM funds WHERE workspace_id = ${workspaceId}
    ORDER BY created_at ASC
  `
}

export async function getFundById(fundId: string) {
  const sql = getDb()
  if (!sql) return null

  const rows = await sql`SELECT * FROM funds WHERE id = ${fundId}`
  return rows[0] || null
}

export async function createFund(input: { workspaceId: string; name: string }) {
  const sql = getDb()
  if (!sql) throw new Error("Base de datos no configurada")

  const id = cuid()
  const rows = await sql`
    INSERT INTO funds (id, workspace_id, name)
    VALUES (${id}, ${input.workspaceId}, ${input.name})
    RETURNING *
  `
  return rows[0]
}

export async function updateFund(fundId: string, input: { name?: string }) {
  const sql = getDb()
  if (!sql) throw new Error("Base de datos no configurada")

  const rows = await sql`
    UPDATE funds SET name = COALESCE(${input.name ?? null}, name)
    WHERE id = ${fundId}
    RETURNING *
  `
  return rows[0]
}

export async function deleteFund(fundId: string) {
  const sql = getDb()
  if (!sql) throw new Error("Base de datos no configurada")

  await sql`DELETE FROM funds WHERE id = ${fundId}`
}

export async function getFundBalance(fundId: string): Promise<number> {
  const sql = getDb()
  if (!sql) return 0

  const [inflow] = await sql`
    SELECT COALESCE(SUM(amount_int), 0)::int as total
    FROM transactions WHERE fund_id = ${fundId} AND type = 'CONTRIBUTION'
  `
  const [outflow] = await sql`
    SELECT COALESCE(SUM(amount_int), 0)::int as total
    FROM transactions WHERE paid_by_fund_id = ${fundId} AND type = 'EXPENSE'
  `
  return (inflow?.total ?? 0) - (outflow?.total ?? 0)
}

export async function getFundsWithBalances(workspaceId: string) {
  const funds = await getFundsByWorkspace(workspaceId)
  return Promise.all(
    funds.map(async (fund: { id: string }) => {
      const balance = await getFundBalance(fund.id)
      return { ...fund, balance }
    })
  )
}
