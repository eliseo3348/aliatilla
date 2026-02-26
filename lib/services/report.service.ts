import { getDb } from "@/lib/db/client"

const SHARED_DEFAULT_SPLIT_A = 65
const SHARED_DEFAULT_SPLIT_B = 35

type PerUserReport = {
  userId: string
  name: string
  paid: number
  shouldPay: number
  net: number
  contributed: number
}

type FundBalance = {
  fundId: string
  name: string
  balance: number
}

type DebtInfo = {
  debtorId: string
  debtorName: string
  creditorId: string
  creditorName: string
  amount: number
} | null

export type MonthlyReport = {
  totalExpenses: number
  totalContributions: number
  perUser: PerUserReport[]
  debt: DebtInfo
  fundBalances: FundBalance[]
}

export async function calculateMonthlyReport(
  workspaceId: string,
  year: number,
  month: number
): Promise<MonthlyReport> {
  const sql = getDb()
  if (!sql) {
    return {
      totalExpenses: 0,
      totalContributions: 0,
      perUser: [],
      debt: null,
      fundBalances: [],
    }
  }

  const startDate = `${year}-${String(month).padStart(2, "0")}-01`
  const endDate = new Date(year, month, 0).toISOString().split("T")[0]

  const workspaceRows = await sql`
    SELECT id, name, type FROM workspaces WHERE id = ${workspaceId}
  `
  const workspace = workspaceRows[0]
  if (!workspace) throw new Error("Planilla no encontrada")

  const members = await sql`
    SELECT wm.user_id, u.name as user_name, u.email as user_email
    FROM workspace_members wm
    JOIN users u ON u.id = wm.user_id
    WHERE wm.workspace_id = ${workspaceId}
    ORDER BY wm.created_at ASC
  `

  const transactions = await sql`
    SELECT * FROM transactions
    WHERE workspace_id = ${workspaceId}
      AND date >= ${startDate}::date
      AND date <= ${endDate}::date
  `

  let totalExpenses = 0
  let totalContributions = 0
  for (const tx of transactions) {
    if (tx.type === "EXPENSE") totalExpenses += tx.amount_int
    if (tx.type === "CONTRIBUTION") totalContributions += tx.amount_int
  }

  const funds = await sql`SELECT * FROM funds WHERE workspace_id = ${workspaceId}`
  const fundBalances: FundBalance[] = await Promise.all(
    funds.map(async (fund: { id: string; name: string }) => {
      const [inflow] = await sql`
        SELECT COALESCE(SUM(amount_int), 0)::int as total
        FROM transactions WHERE fund_id = ${fund.id} AND type = 'CONTRIBUTION'
      `
      const [outflow] = await sql`
        SELECT COALESCE(SUM(amount_int), 0)::int as total
        FROM transactions WHERE paid_by_fund_id = ${fund.id} AND type = 'EXPENSE'
      `
      return {
        fundId: fund.id,
        name: fund.name,
        balance: (inflow?.total ?? 0) - (outflow?.total ?? 0),
      }
    })
  )

  if (workspace.type === "PERSONAL") {
    const perUser: PerUserReport[] = members.map((m: { user_id: string; user_name: string | null; user_email: string }) => ({
      userId: m.user_id,
      name: m.user_name || m.user_email,
      paid: totalExpenses,
      shouldPay: totalExpenses,
      net: 0,
      contributed: totalContributions,
    }))
    return {
      totalExpenses,
      totalContributions,
      perUser,
      debt: null,
      fundBalances,
    }
  }

  if (members.length < 2) {
    return {
      totalExpenses,
      totalContributions,
      perUser: members.map((m: { user_id: string; user_name: string | null; user_email: string }) => ({
        userId: m.user_id,
        name: m.user_name || m.user_email,
        paid: 0,
        shouldPay: 0,
        net: 0,
        contributed: 0,
      })),
      debt: null,
      fundBalances,
    }
  }

  const userAId = members[0].user_id
  const userBId = members[1].user_id
  const userAName = members[0].user_name || members[0].user_email
  const userBName = members[1].user_name || members[1].user_email

  const stats: Record<string, { paid: number; shouldPay: number; contributed: number }> = {
    [userAId]: { paid: 0, shouldPay: 0, contributed: 0 },
    [userBId]: { paid: 0, shouldPay: 0, contributed: 0 },
  }

  for (const tx of transactions) {
    if (tx.type === "EXPENSE") {
      const splitA = tx.split_user_a ?? SHARED_DEFAULT_SPLIT_A
      const splitB = tx.split_user_b ?? SHARED_DEFAULT_SPLIT_B
      stats[userAId].shouldPay += Math.round((tx.amount_int * splitA) / 100)
      stats[userBId].shouldPay += Math.round((tx.amount_int * splitB) / 100)
      if (tx.paid_by_user_id && stats[tx.paid_by_user_id]) {
        stats[tx.paid_by_user_id].paid += tx.amount_int
      }
    }
    if (tx.type === "CONTRIBUTION") {
      if (tx.paid_by_user_id && stats[tx.paid_by_user_id]) {
        stats[tx.paid_by_user_id].contributed += tx.amount_int
      }
    }
  }

  const perUser: PerUserReport[] = [
    {
      userId: userAId,
      name: userAName,
      paid: stats[userAId].paid,
      shouldPay: stats[userAId].shouldPay,
      net: stats[userAId].paid - stats[userAId].shouldPay,
      contributed: stats[userAId].contributed,
    },
    {
      userId: userBId,
      name: userBName,
      paid: stats[userBId].paid,
      shouldPay: stats[userBId].shouldPay,
      net: stats[userBId].paid - stats[userBId].shouldPay,
      contributed: stats[userBId].contributed,
    },
  ]

  let debt: DebtInfo = null
  if (perUser[0].net > 0 && perUser[1].net < 0) {
    debt = {
      debtorId: perUser[1].userId,
      debtorName: perUser[1].name,
      creditorId: perUser[0].userId,
      creditorName: perUser[0].name,
      amount: Math.abs(perUser[1].net),
    }
  } else if (perUser[1].net > 0 && perUser[0].net < 0) {
    debt = {
      debtorId: perUser[0].userId,
      debtorName: perUser[0].name,
      creditorId: perUser[1].userId,
      creditorName: perUser[1].name,
      amount: Math.abs(perUser[0].net),
    }
  }

  return { totalExpenses, totalContributions, perUser, debt, fundBalances }
}
