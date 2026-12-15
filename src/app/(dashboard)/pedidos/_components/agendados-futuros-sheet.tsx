"use client"

import { useState } from "react"
import { CalendarClock, CalendarX, ChevronRight, Clock, Hash } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import type { PedidoCompleto } from "@/lib/types"
import { formatarDataBR } from "../_domain/datas"
import { agruparPorData } from "../_domain/pedido.filters"

interface AgendadosFuturosSheetProps {
  pedidos: PedidoCompleto[]
  onSelecionarData: (data: string) => void
}

interface ItemAgendadoProps {
  pedido: PedidoCompleto
  onSelecionar: () => void
}

function ItemAgendado({ pedido, onSelecionar }: ItemAgendadoProps) {
  return (
    <li>
      <button
        type="button"
        onClick={onSelecionar}
        className="flex w-full items-center gap-3 rounded-lg border bg-card p-3 text-left shadow-sm transition-colors hover:bg-muted/50"
        aria-label={`Ver pedido #${pedido.numero} de ${pedido.cliente} em ${formatarDataBR(pedido.dataEntrega)}`}
      >
        <div className="min-w-0 flex-1 space-y-1">
          <p className="truncate text-sm font-semibold">{pedido.cliente}</p>
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <Hash className="h-3 w-3" aria-hidden="true" />
              {pedido.numero}
            </span>
            {pedido.horaEntrega && (
              <span className="flex items-center gap-1">
                <Clock className="h-3 w-3" aria-hidden="true" />
                {pedido.horaEntrega}
              </span>
            )}
          </div>
          <p className="truncate text-xs text-muted-foreground">{pedido.endereco}</p>
        </div>
        <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
      </button>
    </li>
  )
}

function ListaVazia() {
  return (
    <div className="flex flex-col items-center gap-2 py-12 text-center">
      <CalendarX className="h-10 w-10 text-muted-foreground/40" aria-hidden="true" />
      <p className="text-sm font-medium">Nenhuma viagem agendada</p>
      <p className="text-xs text-muted-foreground">
        Use &quot;Agendar data futura&quot; ao cadastrar um pedido.
      </p>
    </div>
  )
}

export function AgendadosFuturosSheet({ pedidos, onSelecionarData }: AgendadosFuturosSheetProps) {
  const [aberto, setAberto] = useState(false)
  const grupos = agruparPorData(pedidos)
  const total = pedidos.length

  function selecionarData(data: string) {
    setAberto(false)
    onSelecionarData(data)
  }

  return (
    <Sheet open={aberto} onOpenChange={setAberto}>
      <SheetTrigger asChild>
        <Button
          size="sm"
          variant="outline"
          className="h-10 shrink-0 gap-1.5 sm:h-8"
          aria-label={`Viagens agendadas: ${total}`}
        >
          <CalendarClock className="h-4 w-4" aria-hidden="true" />
          <span className="hidden md:inline">Agendadas</span>
          {total > 0 && <Badge className="h-5 min-w-5 justify-center px-1">{total}</Badge>}
        </Button>
      </SheetTrigger>

      <SheetContent className="flex w-full flex-col gap-4 overflow-hidden sm:max-w-md">
        <SheetHeader>
          <SheetTitle>Viagens agendadas</SheetTitle>
          <SheetDescription>
            Viagens futuras que ainda não estão no quadro. Elas aparecem nos dias do quadro
            conforme a data se aproxima.
          </SheetDescription>
        </SheetHeader>

        <div className="-mx-6 flex-1 overflow-y-auto px-6">
          {total === 0 && <ListaVazia />}
          <div className="space-y-5">
            {grupos.map(({ data, pedidos: itens }) => (
              <section key={data} aria-labelledby={`agendados-${data}`} className="space-y-2">
                <h3
                  id={`agendados-${data}`}
                  className="text-xs font-semibold uppercase tracking-wide text-muted-foreground"
                >
                  {formatarDataBR(data)} · {itens.length}
                </h3>
                <ul className="space-y-2">
                  {itens.map((pedido) => (
                    <ItemAgendado
                      key={pedido.id}
                      pedido={pedido}
                      onSelecionar={() => selecionarData(data)}
                    />
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </div>
      </SheetContent>
    </Sheet>
  )
}
