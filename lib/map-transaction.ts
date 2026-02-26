/** Map API transaction (snake_case) to frontend shape (camelCase) */
export function mapTransaction(t: Record<string, unknown>) {
  const date = t.date as string
  return {
    id: t.id,
    date: typeof date === "string" ? date : (date as Date)?.toISOString?.() ?? "",
    type: t.type,
    amountInt: t.amount_int as number,
    note: t.note as string | null,
    paidByUserId: t.paid_by_user_id as string | null,
    paidByFundId: t.paid_by_fund_id as string | null,
    fundId: t.fund_id as string | null,
    splitMode: (t.split_mode as "DEFAULT" | "CUSTOM") ?? "DEFAULT",
    splitA: (t.split_user_a ?? t.split_a) as number | null,
    splitB: (t.split_user_b ?? t.split_b) as number | null,
    paidByUser: t.paid_by_user as { id: string; name: string | null; email: string } | null,
    paidByFund: t.paid_by_fund as { id: string; name: string } | null,
    fund: t.fund as { id: string; name: string } | null,
  }
}
