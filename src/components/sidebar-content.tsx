"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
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
  Map,
  DollarSign,
  LocateFixed,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useAuth } from "@/components/auth-context";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import { useSidebar } from "@/components/sidebar-provider";

import { useUsuario } from "@/lib/use-usuario"
import type { PerfilUsuario } from "@/lib/types"

const menuItems = [
  { label: "Inicio", href: "/inicio", icon: Package, perfis: ["admin", "motorista", "financas", "user"] },
  { label: "Pedidos", href: "/pedidos", icon: Package, perfis: ["admin", "motorista"] },
  { label: "Veículos", href: "/veiculos", icon: Truck, perfis: ["admin"] },
  { label: "Rotas", href: "/rotas", icon: Route, perfis: ["admin"] },
  { label: "Rastreio", href: "/rastreio", icon: Map, perfis: ["admin"] },
  { label: "Usuários", href: "/usuarios", icon: Users, perfis: ["admin"] },
  { label: "Clientes", href: "/clientes", icon: Users, perfis: ["admin"] },
  { label: "Finanças", href: "/financas", icon: DollarSign, perfis: ["admin", "financas"] },
  { label: "Relatórios", href: "/relatorios", icon: BarChart3, perfis: ["admin"] },
  { label: "Chat", href: "/chat", icon: MessageSquare, perfis: ["admin", "motorista", "financas", "user"] },
  { label: "Minha Localização", href: "/minha-localizacao", icon: LocateFixed, perfis: ["motorista"] },
  { label: "Modo Admin", href: "/admin", icon: Shield, perfis: ["admin"] },
];

export function SidebarContent({ onNav }: { onNav?: () => void }) {
  const pathname = usePathname();
  const { user, signOut } = useAuth();
  const { collapsed } = useSidebar();
  const { usuario } = useUsuario();

  const displayName =
    user?.user_metadata?.full_name ??
    user?.user_metadata?.name ??
    user?.email ??
    "Usuário";

  const avatarUrl = usuario?.avatar_url ?? user?.user_metadata?.avatar_url;

  const userPerfis = usuario?.perfis ?? ["user"];

  const filteredMenuItems = menuItems.filter((item) =>
    item.perfis.some((perfil) => userPerfis.includes(perfil as PerfilUsuario))
  );

  const initials = displayName
    .split(" ")
    .filter(
      (w: string) =>
        !["da", "de", "do", "das", "dos", "e"].includes(w.toLowerCase()),
    )
    .map((n: string) => n.charAt(0).toUpperCase())
    .slice(0, 2)
    .join("");

  return (
    <div className="flex h-full flex-col gap-2">
      {/* Logo / Brand */}
      <div
        className={cn(
          "flex h-16 shrink-0 items-center border-b gap-2",
          collapsed ? "justify-center px-2" : "px-4 pr-12",
        )}
      >
        <Droplets className="h-6 w-6 shrink-0 text-primary" />
        {!collapsed && <span className="font-semibold text-lg">moveTrack</span>}
      </div>

      {/* Navigation */}
      <ScrollArea className="min-h-0 flex-1 px-3 py-2">
        <nav className="flex flex-col gap-1">
          {filteredMenuItems.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return collapsed ? (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNav}
                className={cn(
                  "flex items-center justify-center rounded-lg p-2.5 text-sm font-medium transition-colors",
                  active
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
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
                    : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
                )}
              >
                <Icon className="h-5 w-5 shrink-0" />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </ScrollArea>

      <Separator className="shrink-0" />

      {/* User section */}
      <div className={cn("shrink-0 p-4", collapsed && "flex justify-center")}>
        <div className={cn("flex items-center gap-3", collapsed && "flex-col")}>
          <Avatar className="h-9 w-9 shrink-0">
            {avatarUrl && <AvatarImage src={avatarUrl} alt={displayName} />}
            <AvatarFallback className="text-sm bg-primary/10 text-primary">
              {initials}
            </AvatarFallback>
          </Avatar>
          {!collapsed && (
            <>
              <div className="flex-1 overflow-hidden">
                <p className="text-sm font-medium truncate leading-tight">
                  {displayName}
                </p>
                <p className="text-xs text-muted-foreground truncate leading-tight">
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
  );
}
