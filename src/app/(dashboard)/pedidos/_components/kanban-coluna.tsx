import { XCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import type { PedidoCompleto } from "@/lib/types";
import { podeSerPriorizado } from "../_domain/pedido.filters";
import type { OpcoesNovoPedido } from "../_domain/pedido.types";
import { PedidoCard } from "./pedido-card";

interface KanbanColunaProps {
  titulo: string;
  pedidos: PedidoCompleto[];
  total: number;
  variant: "agendado" | "em_andamento" | "finalizado" | "cancelado";
  emptyIcon?: React.ReactNode;
  emptyLabel?: string;
  emptySubLabel?: string;
  emptyAction?: React.ReactNode;
  onPriorizar?: (pedido: PedidoCompleto) => void;
  pedidosDoDia?: PedidoCompleto[];
  opcoes: OpcoesNovoPedido;
}

const VARIANT_STYLES = {
  agendado: {
    header: "bg-blue-50 dark:bg-blue-950/30",
    badge: "bg-blue-500 text-white",
    dot: "bg-blue-400",
    border: "border-blue-100 dark:border-blue-900",
    iconColor: "text-blue-600",
  },
  em_andamento: {
    header: "bg-amber-50 dark:bg-amber-950/30",
    badge: "bg-amber-500 text-white",
    dot: "bg-amber-400",
    border: "border-amber-100 dark:border-amber-900",
    iconColor: "text-amber-600",
  },
  finalizado: {
    header: "bg-green-50 dark:bg-green-950/30",
    badge: "bg-green-500 text-white",
    dot: "bg-green-400",
    border: "border-green-100 dark:border-green-900",
    iconColor: "text-green-600",
  },
  cancelado: {
    header: "bg-red-50 dark:bg-red-950/30",
    badge: "bg-red-500 text-white",
    dot: "bg-red-400",
    border: "border-red-100 dark:border-red-900",
    iconColor: "text-red-600",
  },
};

export function KanbanColuna({
  titulo,
  pedidos,
  total,
  variant,
  emptyIcon,
  emptyLabel,
  emptySubLabel,
  emptyAction,
  onPriorizar,
  pedidosDoDia,
  opcoes,
}: KanbanColunaProps) {
  const styles = VARIANT_STYLES[variant];

  return (
    <div className={cn("flex flex-col rounded-xl border", styles.border)}>
      {/* Header */}
      <div
        className={cn(
          "flex items-center justify-between rounded-t-xl px-4 py-3",
          styles.header,
        )}
      >
        <div className="flex items-center gap-2">
          {variant === "em_andamento" && (
            <div className="flex gap-0.5">
              <span className={cn("h-2 w-2 rounded-full", styles.dot)} />
              <span className={cn("h-2 w-2 rounded-full", styles.dot)} />
              <span className={cn("h-2 w-2 rounded-full", styles.dot)} />
            </div>
          )}
          {variant === "finalizado" && (
            <svg
              className={cn("h-4 w-4", styles.iconColor)}
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2.5}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
          )}
          {variant === "cancelado" && (
            <XCircle className={cn("h-4 w-4", styles.iconColor)} />
          )}
          <span className="text-sm font-semibold">{titulo}</span>
        </div>
        <span
          className={cn(
            "rounded-full px-2 py-0.5 text-xs font-bold",
            styles.badge,
          )}
        >
          {total}
        </span>
      </div>

      {/* Cards */}
      <div
        className="flex flex-col gap-2 overflow-y-auto p-3"
        style={{ maxHeight: "calc(100vh - 220px)" }}
      >
        {pedidos.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 py-12 text-center text-muted-foreground">
            {emptyIcon}
            {emptyLabel && <p className="text-sm font-medium">{emptyLabel}</p>}
            {emptySubLabel && <p className="text-xs">{emptySubLabel}</p>}
            {emptyAction}
          </div>
        ) : (
          <>
            {pedidos.map((pedido) => (
              <PedidoCard
                key={pedido.id}
                pedido={pedido}
                pedidosDoDia={pedidosDoDia}
                onPriorizar={podeSerPriorizado(pedido) ? onPriorizar : undefined}
                opcoes={opcoes}
              />
            ))}
            {total > pedidos.length && (
              <p className="py-2 text-center text-xs text-muted-foreground">
                {pedidos.length}-{Math.min(pedidos.length, total)} de {total}
              </p>
            )}
          </>
        )}
      </div>
    </div>
  );
}
