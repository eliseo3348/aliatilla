"use client"

import { Card, CardContent } from "@/components/ui/card"
import { formatCLP } from "@/lib/format"
import { ArrowRight } from "lucide-react"

type DebtInfo = {
  debtorId: string
  debtorName: string
  creditorId: string
  creditorName: string
  amount: number
} | null

export function DebtSummary({ debt }: { debt: DebtInfo }) {
  if (!debt || debt.amount === 0) {
    return (
      <Card className="border-primary/20 bg-primary/5">
        <CardContent className="p-4 text-center">
          <p className="text-sm font-medium text-primary">
            Estan al dia -- nadie debe nada este mes
          </p>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="border-destructive/20 bg-destructive/5">
      <CardContent className="p-4">
        <div className="flex items-center justify-center gap-3">
          <span className="text-sm font-medium text-foreground">
            {debt.debtorName}
          </span>
          <div className="flex items-center gap-1">
            <ArrowRight className="h-4 w-4 text-muted-foreground" />
          </div>
          <span className="text-sm font-medium text-foreground">
            {debt.creditorName}
          </span>
        </div>
        <p className="text-center mt-1">
          <span className="text-lg font-bold text-destructive">
            {formatCLP(debt.amount)}
          </span>
        </p>
        <p className="text-xs text-muted-foreground text-center mt-1">
          {debt.debtorName} le debe a {debt.creditorName}
        </p>
      </CardContent>
    </Card>
  )
}
