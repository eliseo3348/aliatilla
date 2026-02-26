import { getDb } from "@/lib/db/client"
import cuid from "cuid"

const SHARED_DEFAULT_SPLIT_A = 65
const SHARED_DEFAULT_SPLIT_B = 35

export async function getTransactions(params: {
  workspaceId: string
  year: number
  month: number
  type?: "EXPENSE" | "CONTRIBUTION"
}) {
  const sql = getDb()
  if (!sql) return []

  const startDate = `${params.year}-${String(params.month).padStart(2, "0")}-01`
  const endDate = new Date(params.year, params.month, 0)
    .toISOString()
    .split("T")[0]

  if (params.type) {
    return sql`
      SELECT t.*,
        CASE WHEN t.paid_by_user_id IS NOT NULL THEN
          json_build_object('id', pu.id, 'name', pu.name, 'email', pu.email)
        ELSE NULL END as paid_by_user,
        CASE WHEN t.paid_by_fund_id IS NOT NULL THEN
          json_build_object('id', pf.id, 'name', pf.name)
        ELSE NULL END as paid_by_fund,
        CASE WHEN t.fund_id IS NOT NULL THEN
          json_build_object('id', f.id, 'name', f.name)
        ELSE NULL END as fund
      FROM transactions t
      LEFT JOIN users pu ON pu.id = t.paid_by_user_id
      LEFT JOIN funds pf ON pf.id = t.paid_by_fund_id
      LEFT JOIN funds f ON f.id = t.fund_id
      WHERE t.workspace_id = ${params.workspaceId}
        AND t.date >= ${startDate}::date
        AND t.date <= ${endDate}::date
        AND t.type = ${params.type}
      ORDER BY t.date DESC, t.created_at DESC
    `
  }

  return sql`
    SELECT t.*,
      CASE WHEN t.paid_by_user_id IS NOT NULL THEN
        json_build_object('id', pu.id, 'name', pu.name, 'email', pu.email)
      ELSE NULL END as paid_by_user,
      CASE WHEN t.paid_by_fund_id IS NOT NULL THEN
        json_build_object('id', pf.id, 'name', pf.name)
      ELSE NULL END as paid_by_fund,
      CASE WHEN t.fund_id IS NOT NULL THEN
        json_build_object('id', f.id, 'name', f.name)
      ELSE NULL END as fund
    FROM transactions t
    LEFT JOIN users pu ON pu.id = t.paid_by_user_id
    LEFT JOIN funds pf ON pf.id = t.paid_by_fund_id
    LEFT JOIN funds f ON f.id = t.fund_id
    WHERE t.workspace_id = ${params.workspaceId}
      AND t.date >= ${startDate}::date
      AND t.date <= ${endDate}::date
    ORDER BY t.date DESC, t.created_at DESC
  `
}

export async function getTransactionById(transactionId: string) {
  const sql = getDb()
  if (!sql) return null

  const rows = await sql`
    SELECT t.*,
      CASE WHEN t.paid_by_user_id IS NOT NULL THEN
        json_build_object('id', pu.id, 'name', pu.name, 'email', pu.email)
      ELSE NULL END as paid_by_user,
      CASE WHEN t.paid_by_fund_id IS NOT NULL THEN
        json_build_object('id', pf.id, 'name', pf.name)
      ELSE NULL END as paid_by_fund,
      CASE WHEN t.fund_id IS NOT NULL THEN
        json_build_object('id', f.id, 'name', f.name)
      ELSE NULL END as fund
    FROM transactions t
    LEFT JOIN users pu ON pu.id = t.paid_by_user_id
    LEFT JOIN funds pf ON pf.id = t.paid_by_fund_id
    LEFT JOIN funds f ON f.id = t.fund_id
    WHERE t.id = ${transactionId}
  `
  return rows[0] || null
}

export async function createTransaction(input: {
  workspaceId: string
  date: string
  type: "EXPENSE" | "CONTRIBUTION"
  amountInt: number
  note?: string
  paidByUserId?: string
  paidByFundId?: string
  fundId?: string
  splitMode: string
  splitUserA?: number
  splitUserB?: number
}) {
  const sql = getDb()
  if (!sql) throw new Error("Base de datos no configurada")

  let splitUserA: number | null = input.splitUserA ?? null
  let splitUserB: number | null = input.splitUserB ?? null
  if (input.splitMode === "DEFAULT") {
    splitUserA = SHARED_DEFAULT_SPLIT_A
    splitUserB = SHARED_DEFAULT_SPLIT_B
  }

  const id = cuid()
  const rows = await sql`
    INSERT INTO transactions (
      id, workspace_id, date, type, amount_int, note,
      paid_by_user_id, paid_by_fund_id, fund_id,
      split_mode, split_user_a, split_user_b
    ) VALUES (
      ${id}, ${input.workspaceId}, ${input.date}::date, ${input.type}, ${input.amountInt},
      ${input.note ?? null},
      ${input.paidByUserId ?? null}, ${input.paidByFundId ?? null},
      ${input.fundId ?? null},
      ${input.splitMode}, ${splitUserA}, ${splitUserB}
    )
    RETURNING *
  `
  return rows[0]
}

export async function updateTransaction(
  transactionId: string,
  input: Record<string, unknown>
) {
  const sql = getDb()
  if (!sql) throw new Error("Base de datos no configurada")

  const rows = await sql`
    UPDATE transactions SET
      date = COALESCE(${(input.date as string) ?? null}::date, date),
      amount_int = COALESCE(${(input.amountInt as number) ?? null}, amount_int),
      note = COALESCE(${(input.note as string) ?? null}, note),
      split_mode = COALESCE(${(input.splitMode as string) ?? null}, split_mode),
      split_user_a = COALESCE(${(input.splitUserA as number) ?? null}, split_user_a),
      split_user_b = COALESCE(${(input.splitUserB as number) ?? null}, split_user_b),
      updated_at = now()
    WHERE id = ${transactionId}
    RETURNING *
  `
  return rows[0]
}

export async function deleteTransaction(transactionId: string) {
  const sql = getDb()
  if (!sql) throw new Error("Base de datos no configurada")

  await sql`DELETE FROM transactions WHERE id = ${transactionId}`
}
