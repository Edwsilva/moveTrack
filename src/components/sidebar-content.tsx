"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  Package,
  Truck,
  Route,
  Users,
  BarChart3,
  MessageSquare,
  Shield,
  LogOut,
  Droplets,
  ChevronLeft,
  PanelLeft,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { ScrollArea } from "@/components/ui/scroll-area"
import { useAuth } from "@/components/auth-context"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { cn } from "@/lib/utils"
import { useSidebar } from "@/components/sidebar-provider"

const menuItems = [
  { label: "Pedidos", href: "/pedidos", icon: Package },
  { label: "Veículos", href: "/veiculos", icon: Truck },
  { label: "Rotas", href: "/rotas", icon: Route },
  { label: "Clientes", href: "/clientes", icon: Users },
  { label: "Relatórios", href: "/relatorios", icon: BarChart3 },
  { label: "Chat", href: "/chat", icon: MessageSquare },
  { label: "Modo Admin", href: "/admin", icon: Shield },
]

export function SidebarContent({
  onNav,
}: {
  onNav?: () => void
}) {
  const pathname = usePathname()
  const { user, signOut } = useAuth()
  const { collapsed, toggle } = useSidebar()

  const initials = user?.email?.charAt(0).toUpperCase() ?? "U"

  return (
    <div className="flex h-full flex-col gap-2">
      {/* Logo / Brand */}
      <div
        className={cn(
          "flex h-16 items-center border-b gap-2",
          collapsed ? "justify-center px-2" : "px-4"
        )}
      >
        <Droplets className="h-6 w-6 shrink-0 text-primary" />
        {!collapsed && <span className="font-semibold text-lg">moveTrack</span>}
      </div>

      {/* Navigation */}
      <ScrollArea className="flex-1 px-3 py-2">
        <nav className="flex flex-col gap-1">
          {menuItems.map((item) => {
            const Icon = item.icon
            const active = pathname === item.href
            return collapsed ? (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNav}
                className={cn(
                  "flex items-center justify-center rounded-lg p-2.5 text-sm font-medium transition-colors",
                  active
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                )}
                title={item.label}
              >
                <Icon className="h-5 w-5 shrink-0" />
              </Link>
            ) : (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNav}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                  active
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                )}
              >
                <Icon className="h-5 w-5 shrink-0" />
                {item.label}
              </Link>
            )
          })}
        </nav>
      </ScrollArea>

      <Separator />

      {/* User section */}
      <div className={cn("p-4", collapsed && "flex justify-center")}>
        <div
          className={cn(
            "flex items-center gap-3",
            collapsed && "flex-col"
          )}
        >
          <Avatar className="h-9 w-9 shrink-0">
            <AvatarFallback className="text-sm bg-primary/10 text-primary">
              {initials}
            </AvatarFallback>
          </Avatar>
          {!collapsed && (
            <>
              <div className="flex-1 overflow-hidden">
                <p className="text-sm font-medium truncate">
                  {user?.email ?? "Usuário"}
                </p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={signOut}
                className="shrink-0"
              >
                <LogOut className="h-4 w-4" />
                <span className="sr-only">Sair</span>
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
