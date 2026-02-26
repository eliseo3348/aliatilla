"use client"

import { useState } from "react"
import { formatCLP, formatDate } from "@/lib/format"
import { Receipt, PiggyBank, Trash2, Pencil } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { TransactionForm } from "./transaction-form"
import { fetchWithAuth } from "@/lib/fetch-with-auth"
import { toast } from "sonner"
import { EmptyState } from "./bird-illustration"

type Transaction = {
  id: string
  date: string
  type: "EXPENSE" | "CONTRIBUTION"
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

type Props = {
  transactions: Transaction[]
  type: "EXPENSE" | "CONTRIBUTION"
  onRefresh: () => void
  emptyTitle: string
  emptyDescription: string
}

export function TransactionList({
  transactions,
  type,
  onRefresh,
  emptyTitle,
  emptyDescription,
}: Props) {
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [editTx, setEditTx] = useState<Transaction | null>(null)
  const [deleting, setDeleting] = useState(false)

  async function handleDelete() {
    if (!deleteId) return
    setDeleting(true)
    try {
      const res = await fetchWithAuth(`/api/transactions/${deleteId}`, {
        method: "DELETE",
      })
      if (!res.ok) throw new Error("Error al eliminar")
      toast.success("Movimiento eliminado")
      onRefresh()
    } catch {
      toast.error("Error al eliminar")
    } finally {
      setDeleting(false)
      setDeleteId(null)
    }
  }

  if (transactions.length === 0) {
    return (
      <EmptyState
        variant="perched"
        title={emptyTitle}
        description={emptyDescription}
      />
    )
  }

  return (
    <>
      <div className="divide-y divide-border/50 rounded-lg border border-border/50 bg-card">
        {transactions.map((tx) => (
          <div key={tx.id} className="flex items-center gap-3 px-4 py-3">
            <div
              className={`flex items-center justify-center h-9 w-9 rounded-lg shrink-0 ${
                tx.type === "EXPENSE" ? "bg-destructive/10" : "bg-primary/10"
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
                {tx.paidByUser &&
                  ` - ${tx.paidByUser.name || tx.paidByUser.email}`}
                {tx.paidByFund && ` - Fondo: ${tx.paidByFund.name}`}
                {tx.fund && ` -> ${tx.fund.name}`}
                {tx.splitMode === "CUSTOM" &&
                  ` (${tx.splitA}/${tx.splitB})`}
              </p>
            </div>
            <span
              className={`text-sm font-semibold whitespace-nowrap ${
                tx.type === "EXPENSE" ? "text-destructive" : "text-primary"
              }`}
            >
              {tx.type === "EXPENSE" ? "-" : "+"}
              {formatCLP(tx.amountInt)}
            </span>
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                onClick={() => setEditTx(tx)}
              >
                <Pencil className="h-3.5 w-3.5" />
                <span className="sr-only">Editar</span>
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-destructive hover:text-destructive"
                onClick={() => setDeleteId(tx.id)}
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span className="sr-only">Eliminar</span>
              </Button>
            </div>
          </div>
        ))}
      </div>

      <AlertDialog
        open={!!deleteId}
        onOpenChange={() => setDeleteId(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Eliminar movimiento</AlertDialogTitle>
            <AlertDialogDescription>
              Esta accion no se puede deshacer. Se eliminara permanentemente
              este registro.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={deleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleting ? "Eliminando..." : "Eliminar"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={!!editTx} onOpenChange={() => setEditTx(null)}>
        <DialogContent className="max-w-md max-h-[90dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              Editar {type === "EXPENSE" ? "gasto" : "aporte"}
            </DialogTitle>
          </DialogHeader>
          {editTx && (
            <TransactionForm
              type={type}
              initialData={editTx}
              onSuccess={() => {
                setEditTx(null)
                onRefresh()
              }}
              onCancel={() => setEditTx(null)}
            />
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}
