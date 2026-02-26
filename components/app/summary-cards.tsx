"use client"

import { Card, CardContent } from "@/components/ui/card"
import { formatCLP } from "@/lib/format"
import { Receipt, PiggyBank, TrendingDown, TrendingUp } from "lucide-react"

type Props = {
  totalExpenses: number
  totalContributions: number
  perUser: {
    userId: string
    name: string
    paid: number
    shouldPay: number
    net: number
    contributed: number
  }[]
}

export function SummaryCards({
  totalExpenses,
  totalContributions,
  perUser,
}: Props) {
  return (
    <div className="grid grid-cols-2 gap-3">
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center gap-2 mb-1">
            <div className="flex items-center justify-center h-8 w-8 rounded-lg bg-destructive/10">
              <Receipt className="h-4 w-4 text-destructive" />
            </div>
          </div>
          <p className="text-xs text-muted-foreground">Total Gastos</p>
          <p className="text-lg font-bold text-foreground">
            {formatCLP(totalExpenses)}
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-4">
          <div className="flex items-center gap-2 mb-1">
            <div className="flex items-center justify-center h-8 w-8 rounded-lg bg-primary/10">
              <PiggyBank className="h-4 w-4 text-primary" />
            </div>
          </div>
          <p className="text-xs text-muted-foreground">Total Aportes</p>
          <p className="text-lg font-bold text-foreground">
            {formatCLP(totalContributions)}
          </p>
        </CardContent>
      </Card>

      {perUser.map((user) => (
        <Card key={user.userId}>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-1">
              <div className="flex items-center justify-center h-8 w-8 rounded-lg bg-accent/50">
                {user.net >= 0 ? (
                  <TrendingUp className="h-4 w-4 text-primary" />
                ) : (
                  <TrendingDown className="h-4 w-4 text-destructive" />
                )}
              </div>
            </div>
            <p className="text-xs text-muted-foreground truncate">
              {user.name}
            </p>
            <p className="text-sm font-medium text-foreground">
              Pago: {formatCLP(user.paid)}
            </p>
            <p className="text-xs text-muted-foreground">
              Debe: {formatCLP(user.shouldPay)}
            </p>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
