"use client"

import { Search, Plus, PanelLeft } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useSidebar } from "@/components/sidebar-provider"
import { useIsMobile } from "@/lib/use-is-mobile"

export function Header() {
  const { toggle, openMobile } = useSidebar()
  const isMobile = useIsMobile()

  const handleSidebar = () => {
    if (isMobile) {
      openMobile()
    } else {
      toggle()
    }
  }

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-4 border-b bg-background px-4 md:px-6">
      <Button
        variant="ghost"
        size="icon"
        onClick={handleSidebar}
        className="shrink-0"
      >
        <PanelLeft className="h-5 w-5" />
        <span className="sr-only">Menu</span>
      </Button>

      <div className="flex items-center gap-2 font-semibold text-lg">
        <span className="text-primary">moveTrack</span>
      </div>

      <div className="ml-auto flex items-center gap-3">
        <div className="relative hidden sm:block">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Buscar pedido..."
            className="w-48 pl-8 lg:w-64"
          />
        </div>
        <Button variant="ghost" size="icon" className="sm:hidden">
          <Search className="h-5 w-5" />
          <span className="sr-only">Buscar</span>
        </Button>
        <Button size="icon" className="shrink-0">
          <Plus className="h-5 w-5" />
          <span className="sr-only">Novo pedido</span>
        </Button>
      </div>
    </header>
  )
}
