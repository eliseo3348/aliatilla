"use client"

import { Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export function FAB({
  onClick,
  className,
  label = "Agregar",
}: {
  onClick: () => void
  className?: string
  label?: string
}) {
  return (
    <Button
      onClick={onClick}
      size="lg"
      className={cn(
        "fixed bottom-20 right-4 sm:bottom-6 sm:right-6 h-14 w-14 rounded-full shadow-lg z-50",
        className
      )}
      aria-label={label}
    >
      <Plus className="h-6 w-6" />
    </Button>
  )
}
