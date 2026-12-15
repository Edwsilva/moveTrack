"use client"

import { PanelLeft } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useSidebar } from "@/components/sidebar-provider"
import { useIsMobile } from "@/lib/use-is-mobile"

export function Header() {
  const { toggle, openMobile } = useSidebar()
  const isMobile = useIsMobile()

  const handleSidebar = () => {
    const abaixoDoBreakpoint =
      typeof window !== "undefined" ? window.innerWidth < 768 : isMobile

    if (abaixoDoBreakpoint) {
      openMobile()
    } else {
      toggle()
    }
  }

  return (
    <header className="sticky top-0 z-40 flex h-16 items-center gap-4 border-b bg-background px-4 md:px-6">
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

    </header>
  )
}
