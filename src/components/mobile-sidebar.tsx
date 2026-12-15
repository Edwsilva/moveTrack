"use client"

import { Sheet, SheetContent } from "@/components/ui/sheet"
import { SidebarContent } from "@/components/sidebar-content"
import { useSidebar } from "@/components/sidebar-provider"

export function MobileSidebar() {
  const { mobileOpen, closeMobile } = useSidebar()

  return (
    <Sheet open={mobileOpen} onOpenChange={(open) => !open && closeMobile()}>
      <SheetContent side="left" className="max-w-[85vw] overflow-hidden p-0 w-72">
        <SidebarContent onNav={closeMobile} />
      </SheetContent>
    </Sheet>
  )
}
