"use client"

import { SidebarContent } from "@/components/sidebar-content"
import { useSidebar } from "@/components/sidebar-provider"
import { cn } from "@/lib/utils"

export function Sidebar() {
  const { collapsed } = useSidebar()

  return (
    <div
      className={cn(
        "flex h-full flex-col border-r bg-background transition-all duration-300",
        collapsed ? "w-16" : "w-64"
      )}
    >
      <SidebarContent />
    </div>
  )
}
