"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import {
  LayoutDashboard,
  LayoutGrid,
  Receipt,
  PiggyBank,
  Wallet,
  Settings,
} from "lucide-react"

const navItems = [
  { href: "/workspaces", label: "Mis planillas", icon: LayoutGrid },
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/expenses", label: "Gastos", icon: Receipt },
  { href: "/contributions", label: "Aportes", icon: PiggyBank },
  { href: "/funds", label: "Fondos", icon: Wallet },
  { href: "/settings", label: "Ajustes", icon: Settings },
]

export function SidebarNav() {
  const pathname = usePathname()

  return (
    <aside className="hidden sm:flex flex-col w-52 border-r border-border/50 bg-sidebar py-4 px-3 gap-1">
      {navItems.map((item) => {
        const Icon = item.icon
        const isActive = pathname === item.href
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors",
              isActive
                ? "bg-primary/10 text-primary"
                : "text-muted-foreground hover:bg-secondary hover:text-foreground"
            )}
          >
            <Icon className="h-4 w-4" />
            {item.label}
          </Link>
        )
      })}
    </aside>
  )
}
