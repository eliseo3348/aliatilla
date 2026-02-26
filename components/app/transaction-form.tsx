"use client"

import { useState, useEffect } from "react"
import { useAppContext } from "@/contexts/app-context"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Loader2 } from "lucide-react"
import { fetchWithAuth } from "@/lib/fetch-with-auth"
import { toast } from "sonner"

type Fund = {
  id: string
  name: string
  balance: number
}

type TransactionFormProps = {
  type: "EXPENSE" | "CONTRIBUTION"
  onSuccess: () => void
  onCancel: () => void
  initialData?: {
    id: string
    date: string
    amountInt: number
    note: string | null
    paidByUserId: string | null
    paidByFundId: string | null
    fundId: string | null
    splitMode: "DEFAULT" | "CUSTOM"
    splitA: number | null
    splitB: number | null
  }
}

export function TransactionForm({
  type,
  onSuccess,
  onCancel,
  initialData,
}: TransactionFormProps) {
  const { selectedWorkspace, members } = useAppContext()
  const isPersonal = selectedWorkspace?.type === "PERSONAL"
  const [funds, setFunds] = useState<Fund[]>([])
  const [date, setDate] = useState(
    initialData?.date?.slice(0, 10) ?? new Date().toISOString().slice(0, 10)
  )
  const [amount, setAmount] = useState(
    initialData?.amountInt?.toString() ?? ""
  )
  const [note, setNote] = useState(initialData?.note ?? "")
  const [paidByUserId, setPaidByUserId] = useState(
    initialData?.paidByUserId ?? ""
  )
  const [paidByFundId, setPaidByFundId] = useState(
    initialData?.paidByFundId ?? ""
  )
  const [fundId, setFundId] = useState(initialData?.fundId ?? "")
  const [useCustomSplit, setUseCustomSplit] = useState(
    initialData?.splitMode === "CUSTOM"
  )
  const [splitA, setSplitA] = useState(
    initialData?.splitA?.toString() ?? "65"
  )
  const [splitB, setSplitB] = useState(
    initialData?.splitB?.toString() ?? "35"
  )
  const [isLoading, setIsLoading] = useState(false)
  const [payerType, setPayerType] = useState<"user" | "fund">(
    initialData?.paidByFundId ? "fund" : "user"
  )

  useEffect(() => {
    if (!selectedWorkspace) return
    fetchWithAuth(`/api/funds?workspaceId=${selectedWorkspace.id}`)
      .then((res) => res.json())
      .then((data) => setFunds(data.funds ?? []))
      .catch(() => {})
  }, [selectedWorkspace])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!selectedWorkspace) return

    setIsLoading(true)
    try {
      const body: Record<string, unknown> = {
        workspaceId: selectedWorkspace.id,
        date,
        type,
        amountInt: parseInt(amount),
        note: note || undefined,
        splitMode: useCustomSplit ? "CUSTOM" : "DEFAULT",
      }

      if (type === "EXPENSE") {
        if (payerType === "user") {
          body.paidByUserId = paidByUserId
        } else {
          body.paidByFundId = paidByFundId
        }
      }

      if (type === "CONTRIBUTION") {
        body.paidByUserId = paidByUserId
        body.fundId = fundId
      }

      if (!isPersonal && useCustomSplit) {
        body.splitUserA = parseInt(splitA)
        body.splitUserB = parseInt(splitB)
      }

      const url = initialData
        ? `/api/transactions/${initialData.id}`
        : "/api/transactions"
      const method = initialData ? "PATCH" : "POST"

      const res = await fetchWithAuth(url, {
        method,
        body: JSON.stringify(body),
      })

      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || "Error al guardar")
      }

      toast.success(
        initialData
          ? "Movimiento actualizado"
          : type === "EXPENSE"
            ? "Gasto registrado"
            : "Aporte registrado"
      )
      onSuccess()
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Error al guardar"
      toast.error(message)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor="date">Fecha</Label>
        <Input
          id="date"
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          required
          disabled={isLoading}
        />
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="amount">Monto (CLP)</Label>
        <Input
          id="amount"
          type="number"
          placeholder="Ej: 25000"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          required
          min={1}
          disabled={isLoading}
        />
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="note">Nota (opcional)</Label>
        <Input
          id="note"
          type="text"
          placeholder="Ej: Supermercado"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={255}
          disabled={isLoading}
        />
      </div>

      {type === "EXPENSE" && (
        <>
          <div className="flex flex-col gap-2">
            <Label>Pagado por</Label>
            <Select
              value={payerType}
              onValueChange={(val) => setPayerType(val as "user" | "fund")}
            >
              <SelectTrigger className="h-9 text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="user">Un miembro</SelectItem>
                <SelectItem value="fund">Un fondo</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {payerType === "user" ? (
            <div className="flex flex-col gap-2">
              <Label>Miembro</Label>
              <Select value={paidByUserId} onValueChange={setPaidByUserId}>
                <SelectTrigger className="h-9 text-sm">
                  <SelectValue placeholder="Seleccionar" />
                </SelectTrigger>
                <SelectContent>
                  {members.map((m) => (
                    <SelectItem key={m.userId} value={m.userId}>
                      {m.user.name || m.user.email}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              <Label>Fondo</Label>
              <Select value={paidByFundId} onValueChange={setPaidByFundId}>
                <SelectTrigger className="h-9 text-sm">
                  <SelectValue placeholder="Seleccionar fondo" />
                </SelectTrigger>
                <SelectContent>
                  {funds.map((f) => (
                    <SelectItem key={f.id} value={f.id}>
                      {f.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
        </>
      )}

      {type === "CONTRIBUTION" && (
        <>
          <div className="flex flex-col gap-2">
            <Label>Quien aporta</Label>
            <Select value={paidByUserId} onValueChange={setPaidByUserId}>
              <SelectTrigger className="h-9 text-sm">
                <SelectValue placeholder="Seleccionar miembro" />
              </SelectTrigger>
              <SelectContent>
                {members.map((m) => (
                  <SelectItem key={m.userId} value={m.userId}>
                    {m.user.name || m.user.email}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-2">
            <Label>Fondo destino</Label>
            <Select value={fundId} onValueChange={setFundId}>
              <SelectTrigger className="h-9 text-sm">
                <SelectValue placeholder="Seleccionar fondo" />
              </SelectTrigger>
              <SelectContent>
                {funds.map((f) => (
                  <SelectItem key={f.id} value={f.id}>
                    {f.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </>
      )}

      {type === "EXPENSE" && !isPersonal && (
        <div className="flex flex-col gap-3 rounded-lg border border-border/50 p-3">
          <div className="flex items-center justify-between">
            <Label htmlFor="custom-split" className="text-sm">
              Split personalizado
            </Label>
            <Switch
              id="custom-split"
              checked={useCustomSplit}
              onCheckedChange={setUseCustomSplit}
              disabled={isLoading}
            />
          </div>

          {useCustomSplit && (
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1">
                <Label className="text-xs text-muted-foreground">
                  {members[0]?.user.name || "Miembro A"} (%)
                </Label>
                <Input
                  type="number"
                  value={splitA}
                  onChange={(e) => {
                    setSplitA(e.target.value)
                    setSplitB((100 - parseInt(e.target.value || "0")).toString())
                  }}
                  min={0}
                  max={100}
                  disabled={isLoading}
                />
              </div>
              <div className="flex flex-col gap-1">
                <Label className="text-xs text-muted-foreground">
                  {members[1]?.user.name || "Miembro B"} (%)
                </Label>
                <Input
                  type="number"
                  value={splitB}
                  onChange={(e) => {
                    setSplitB(e.target.value)
                    setSplitA((100 - parseInt(e.target.value || "0")).toString())
                  }}
                  min={0}
                  max={100}
                  disabled={isLoading}
                />
              </div>
            </div>
          )}
        </div>
      )}

      <div className="flex gap-2 pt-2">
        <Button
          type="button"
          variant="outline"
          className="flex-1"
          onClick={onCancel}
          disabled={isLoading}
        >
          Cancelar
        </Button>
        <Button type="submit" className="flex-1" disabled={isLoading}>
          {isLoading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : initialData ? (
            "Guardar"
          ) : (
            "Registrar"
          )}
        </Button>
      </div>
    </form>
  )
}
