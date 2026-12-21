"use client";

import { cva } from "class-variance-authority";
import { ShoppingCart, Truck, type LucideIcon } from "lucide-react";

export type AbaPedidos = "pedidos" | "motoristas";

const abaVariants = cva(
  "flex items-center gap-1.5 rounded-md px-3 py-2.5 text-sm font-medium transition-colors sm:py-1.5",
  {
    variants: {
      ativa: {
        true: "bg-foreground text-background shadow-sm",
        false: "text-muted-foreground hover:text-foreground",
      },
    },
  },
);

const ABAS: { valor: AbaPedidos; label: string; icone: LucideIcon }[] = [
  { valor: "pedidos", label: "Pedidos", icone: ShoppingCart },
  { valor: "motoristas", label: "Motoristas", icone: Truck },
];

interface AbasPedidosProps {
  ativa: AbaPedidos;
  onChange: (aba: AbaPedidos) => void;
}

export function AbasPedidos({ ativa, onChange }: AbasPedidosProps) {
  return (
    <div
      role="tablist"
      className="flex shrink-0 items-center gap-1 rounded-lg border bg-muted/40 p-1"
    >
      {ABAS.map(({ valor, label, icone: Icone }) => (
        <button
          key={valor}
          type="button"
          role="tab"
          aria-selected={ativa === valor}
          aria-label={label}
          onClick={() => onChange(valor)}
          className={abaVariants({ ativa: ativa === valor })}
        >
          <Icone className="h-4 w-4" aria-hidden="true" />
          <span className="hidden sm:inline">{label}</span>
        </button>
      ))}
    </div>
  );
}
