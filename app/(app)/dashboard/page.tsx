"use client"

import { useEffect, useState } from "react"
import { useAppContext } from "@/contexts/app-context"
import { DebtSummary } from "@/components/app/debt-summary"
import { SummaryCards } from "@/components/app/summary-cards"
import { RecentTransactions } from "@/components/app/recent-transactions"
import { EmptyState } from "@/components/app/bird-illustration"
import { getMonthName, formatCLP } from "@/lib/format"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Wallet, Loader2 } from "lucide-react"
import { fetchWithAuth } from "@/lib/fetch-with-auth"
import { mapTransaction } from "@/lib/map-transaction"

type MonthlyReport = {
  totalExpenses: number
  totalContributions: number
  perUser: { userId: string; name: string; paid: number; shouldPay: number; net: number; contributed: number }[]
  debt: { debtorId: string; debtorName: string; creditorId: string; creditorName: string; amount: number } | null
  fundBalances: { fundId: string; name: string; balance: number }[]
}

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

export default function DashboardPage() {
  const { selectedWorkspace, month, year } = useAppContext()
  const [report, setReport] = useState<MonthlyReport | null>(null)
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!selectedWorkspace) {
      setReport(null)
      setTransactions([])
      setLoading(false)
      return
    }
    let cancelled = false
    setLoading(true)
    setError(null)
    const workspaceId = selectedWorkspace.id
    const params = new URLSearchParams({
      workspaceId,
      year: String(year),
      month: String(month),
    })
    Promise.all([
      fetchWithAuth(`/api/reports/monthly?${params}`).then((r) => r.json()),
      fetchWithAuth(`/api/transactions?${params}`).then((r) => r.json()),
    ])
      .then(([reportRes, txRes]) => {
        if (cancelled) return
        setReport(reportRes.report ?? null)
        const list = Array.isArray(txRes.transactions) ? txRes.transactions : []
        setTransactions(list.map((t: Record<string, unknown>) => mapTransaction(t)))
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Error al cargar")
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => { cancelled = true }
  }, [selectedWorkspace?.id, year, month])

  if (!selectedWorkspace) {
    return (
      <EmptyState
        variant="nest"
        title="Sin planilla seleccionada"
        description="Selecciona una planilla para ver el resumen."
      />
    )
  }

  if (loading) {
    return (
      <div className="flex min-h-[200px] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  if (error) {
    return (
      <EmptyState
        variant="nest"
        title="Error"
        description={error}
      />
    )
  }

  const safeReport: MonthlyReport = report ?? {
    totalExpenses: 0,
    totalContributions: 0,
    perUser: [],
    debt: null,
    fundBalances: [],
  }

  return (
    <div className="flex flex-col gap-4 max-w-2xl mx-auto">
      <div>
        <h2 className="text-xl font-bold text-foreground text-balance">
          {getMonthName(month)} {year}
        </h2>
        <p className="text-sm text-muted-foreground">
          Resumen mensual de {selectedWorkspace.name}
        </p>
      </div>

      {selectedWorkspace.type === "SHARED" && (
        <DebtSummary debt={safeReport.debt} />
      )}

      <SummaryCards
        totalExpenses={safeReport.totalExpenses}
        totalContributions={safeReport.totalContributions}
        perUser={safeReport.perUser}
      />

      {safeReport.fundBalances.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Fondos</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y divide-border/50">
              {safeReport.fundBalances.map((fund) => (
                <div
                  key={fund.fundId}
                  className="flex items-center justify-between px-4 py-3"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex items-center justify-center h-8 w-8 rounded-lg bg-accent/50">
                      <Wallet className="h-4 w-4 text-foreground" />
                    </div>
                    <span className="text-sm font-medium text-foreground">
                      {fund.name}
                    </span>
                  </div>
                  <span
                    className={`text-sm font-semibold ${
                      fund.balance >= 0 ? "text-primary" : "text-destructive"
                    }`}
                  >
                    {formatCLP(fund.balance)}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <RecentTransactions transactions={transactions} />
    </div>
  )
}
