import { cva } from "class-variance-authority"
import {
  AlertTriangle,
  Droplets,
  Hash,
  MapPin,
  Navigation,
  RefreshCw,
  Siren,
  Truck,
  XCircle,
  Zap,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import type { PedidoCompleto } from "@/lib/types"
import type { OpcoesNovoPedido } from "../_domain/pedido.types"
import { AssociarMotoristaBotao } from "./associar-motorista-botao"
import { ReagendarPedidoBotao } from "./reagendar-pedido-botao"
import { PedidoAcoes } from "./pedido-acoes"

interface PedidoCardProps {
  pedido: PedidoCompleto
  onPriorizar?: (pedido: PedidoCompleto) => void
  pedidosDoDia?: PedidoCompleto[]
  opcoes: OpcoesNovoPedido
}

const cardVariants = cva("space-y-2 rounded-lg border bg-card p-3 shadow-sm", {
  variants: {
    urgente: {
      true: "border-red-300 ring-1 ring-red-200 dark:border-red-800 dark:ring-red-900",
      false: "",
    },
  },
})

function BadgeMotorista({ nome, iniciais, cor }: { nome: string; iniciais: string; cor: string }) {
  return (
    <div
      className="flex min-w-0 max-w-[110px] items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-medium text-white"
      style={{ backgroundColor: cor }}
    >
      <span className="h-4 w-4 rounded-full bg-white/30 text-center text-[10px] leading-4">
        {iniciais.charAt(0)}
      </span>
      <span className="truncate">{nome}</span>
    </div>
  )
}

export function PedidoCard({ pedido, pedidosDoDia = [], onPriorizar, opcoes }: PedidoCardProps) {
  const totalLitros = pedido.volumeLitros.toLocaleString("pt-BR")

  return (
    <div className={cardVariants({ urgente: pedido.urgente })}>
      {pedido.urgente && (
        <Badge variant="destructive" className="gap-1">
          <Siren className="h-3 w-3" aria-hidden="true" />
          Urgente
        </Badge>
      )}

      {/* Linha 1: cliente + motorista */}
      <div className="flex items-start justify-between gap-2">
        <span className="min-w-0 flex-1 truncate text-sm font-semibold leading-tight">{pedido.cliente}</span>
        <div className="flex shrink-0 items-center gap-1">
          {pedido.motorista && (
            <BadgeMotorista
              nome={pedido.motorista.nome}
              iniciais={pedido.motorista.iniciais}
              cor={pedido.motorista.cor}
            />
          )}
          <PedidoAcoes pedido={pedido} pedidosDoDia={pedidosDoDia} />
        </div>
      </div>

      {/* Linha 2: distância + número */}
      <div className="flex items-center gap-3 text-xs text-muted-foreground">
        {pedido.distanciaKm !== undefined && (
          <span className="flex items-center gap-1">
            <Navigation className="h-3 w-3" />
            {pedido.distanciaKm}km
          </span>
        )}
        <span className="flex items-center gap-1">
          <Hash className="h-3 w-3" />
          {pedido.numero}
        </span>
      </div>

      {/* Linha 3: endereço */}
      <div className="flex items-start gap-1 text-xs text-muted-foreground">
        <MapPin className="mt-0.5 h-3 w-3 shrink-0" />
        <span className="min-w-0 break-words leading-tight">{pedido.endereco}</span>
      </div>

      {/* Complemento ou observação */}
      {pedido.complemento && (
        <p className="text-xs font-medium text-foreground">{pedido.complemento}</p>
      )}
      {pedido.observacao && (
        <div className="flex items-center gap-1 text-xs text-amber-600">
          <AlertTriangle className="h-3 w-3 shrink-0" />
          <span className="min-w-0 break-words">{pedido.observacao}</span>
        </div>
      )}

      {pedido.motivoCancelamento && (
        <div className="flex items-start gap-1 rounded-md bg-red-50 px-2 py-1 text-xs text-red-700 dark:bg-red-950 dark:text-red-300">
          <XCircle className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
          <span className="min-w-0 break-words">Cancelado: {pedido.motivoCancelamento}</span>
        </div>
      )}

      {/* Reagendamentos */}
      {pedido.reagendamentos !== undefined && pedido.reagendamentos > 0 && (
        <div className="flex items-center gap-1 rounded-md bg-amber-50 px-2 py-1 text-xs font-medium text-amber-700 dark:bg-amber-950 dark:text-amber-300">
          <RefreshCw className="h-3 w-3" />
          <span className="min-w-0 break-words">
            {pedido.reagendamentos} Reagendamento{pedido.reagendamentos > 1 ? "s" : ""}
          </span>
        </div>
      )}

      {/* Atualizado em */}
      <p className="text-xs text-muted-foreground">Atualizado {pedido.atualizadoEm}</p>

      {/* Volume */}
      <div className="flex items-center gap-1 text-xs font-medium">
        <Droplets className="h-3.5 w-3.5 text-orange-500" />
        <span>{totalLitros} Ltrs</span>
      </div>

      {/* Itens de entrega */}
      <div className="space-y-0.5">
        {pedido.itens.map((item, i) => (
          <div key={i} className="flex items-center gap-1 text-xs text-muted-foreground">
            <Truck className="h-3 w-3 shrink-0 text-blue-500" />
            <span>
              {item.tipo} - {item.quantidade}x {item.volumeLitros.toLocaleString("pt-BR")}L
            </span>
          </div>
        ))}
      </div>

      <AssociarMotoristaBotao pedido={pedido} opcoes={opcoes} />
      <ReagendarPedidoBotao pedido={pedido} />
      {onPriorizar && (
        <Button
          size="sm"
          variant="destructive"
          className="h-10 w-full gap-1.5 sm:h-8"
          onClick={() => onPriorizar(pedido)}
          aria-label={`Priorizar pedido urgente #${pedido.numero}`}
        >
          <Zap className="h-3.5 w-3.5" aria-hidden="true" />
          Priorizar
        </Button>
      )}
    </div>
  )
}
