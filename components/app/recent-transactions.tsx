"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { formatCLP, formatDate } from "@/lib/format"
import { Receipt, PiggyBank } from "lucide-react"
import { EmptyState } from "./bird-illustration"

type Transaction = {
  id: string
  date: string
  type: "EXPENSE" | "CONTRIBUTION"
  amountInt: number
  note: string | null
  paidByUser: { id: string; name: string | null; email: string } | null
  paidByFund: { id: string; name: string } | null
  fund: { id: string; name: string } | null
}

export function RecentTransactions({
  transactions,
}: {
  transactions: Transaction[]
}) {
  if (transactions.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Movimientos recientes</CardTitle>
        </CardHeader>
        <CardContent>
          <EmptyState
            variant="perched"
            title="Sin movimientos"
            description="Agrega tu primer gasto o aporte para verlo aqui."
          />
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Movimientos recientes</CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <div className="divide-y divide-border/50">
          {transactions.slice(0, 5).map((tx) => (
            <div
              key={tx.id}
              className="flex items-center gap-3 px-4 py-3"
            >
              <div
                className={`flex items-center justify-center h-8 w-8 rounded-lg shrink-0 ${
                  tx.type === "EXPENSE"
                    ? "bg-destructive/10"
                    : "bg-primary/10"
                }`}
              >
                {tx.type === "EXPENSE" ? (
                  <Receipt className="h-4 w-4 text-destructive" />
                ) : (
                  <PiggyBank className="h-4 w-4 text-primary" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-foreground truncate">
                  {tx.note || (tx.type === "EXPENSE" ? "Gasto" : "Aporte")}
                </p>
                <p className="text-xs text-muted-foreground">
                  {formatDate(tx.date)}
                  {tx.paidByUser && ` - ${tx.paidByUser.name || tx.paidByUser.email}`}
                  {tx.fund && ` - ${tx.fund.name}`}
                </p>
              </div>
              <span
                className={`text-sm font-semibold whitespace-nowrap ${
                  tx.type === "EXPENSE"
                    ? "text-destructive"
                    : "text-primary"
                }`}
              >
                {tx.type === "EXPENSE" ? "-" : "+"}
                {formatCLP(tx.amountInt)}
              </span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
