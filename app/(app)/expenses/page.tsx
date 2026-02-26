"use client"

import { useState, useEffect, useCallback } from "react"
import { useAppContext } from "@/contexts/app-context"
import { TransactionList } from "@/components/app/transaction-list"
import { FAB } from "@/components/app/fab"
import { EmptyState } from "@/components/app/bird-illustration"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { getMonthName } from "@/lib/format"
import { TransactionForm } from "@/components/app/transaction-form"
import { fetchWithAuth } from "@/lib/fetch-with-auth"
import { mapTransaction } from "@/lib/map-transaction"

type Transaction = {
  id: string
  date: string
  type: "EXPENSE"
  amountInt: number
  note: string | null
  paidByUserId: string | null
  paidByFundId: string | null
  fundId: string | null
  splitMode: "DEFAULT" | "CUSTOM"
  splitA: number | null
  splitB: number | null
  paidByUser: { id: string; name: string | null; email: string } | null
  paidByFund: { id: string; name: string } | null
  fund: { id: string; name: string } | null
}

async function fetchExpenses(
  workspaceId: string,
  year: number,
  month: number
): Promise<Transaction[]> {
  const params = new URLSearchParams({
    workspaceId,
    year: String(year),
    month: String(month),
    type: "EXPENSE",
  })
  const res = await fetchWithAuth(`/api/transactions?${params}`)
  const data = await res.json()
  const list = Array.isArray(data.transactions) ? data.transactions : []
  return list.map((t: Record<string, unknown>) => mapTransaction(t))
}

export default function ExpensesPage() {
  const { selectedWorkspace, month, year } = useAppContext()
  const [showForm, setShowForm] = useState(false)
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    if (!selectedWorkspace) {
      setTransactions([])
      setLoading(false)
      return
    }
    setLoading(true)
    try {
      const list = await fetchExpenses(selectedWorkspace.id, year, month)
      setTransactions(list)
    } catch {
      setTransactions([])
    } finally {
      setLoading(false)
    }
  }, [selectedWorkspace?.id, year, month])

  useEffect(() => {
    load()
  }, [load])

  if (!selectedWorkspace) {
    return (
      <EmptyState
        variant="nest"
        title="Sin planilla seleccionada"
        description="Selecciona una planilla para ver los gastos."
      />
    )
  }

  return (
    <div className="flex flex-col gap-4 max-w-2xl mx-auto">
      <div>
        <h2 className="text-xl font-bold text-foreground">Gastos</h2>
        <p className="text-sm text-muted-foreground">
          {getMonthName(month)} {year} - {selectedWorkspace.name}
        </p>
      </div>

      {loading ? (
        <p className="text-sm text-muted-foreground">Cargando...</p>
      ) : (
        <TransactionList
          transactions={transactions}
          type="EXPENSE"
          onRefresh={load}
          emptyTitle="Sin gastos"
          emptyDescription="No hay gastos registrados este mes."
        />
      )}

      <FAB onClick={() => setShowForm(true)} label="Agregar gasto" />

      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="max-w-md max-h-[90dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Nuevo gasto</DialogTitle>
          </DialogHeader>
          <TransactionForm
            type="EXPENSE"
            onSuccess={() => {
              setShowForm(false)
              load()
            }}
            onCancel={() => setShowForm(false)}
          />
        </DialogContent>
      </Dialog>
    </div>
  )
}
