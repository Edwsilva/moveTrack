"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { CalendarClock } from "lucide-react"
import { Button } from "@/components/ui/button"
import type { PedidoCompleto } from "@/lib/types"
import { STATUS_REAGENDAVEIS } from "../_domain/reagendamento.schema"
import { ReagendarPedidoDialog } from "./reagendar-pedido-dialog"

interface ReagendarPedidoBotaoProps {
  pedido: Pick<PedidoCompleto, "id" | "numero" | "cliente" | "status" | "dataEntrega" | "horaEntrega">
}

function podeReagendar(status: PedidoCompleto["status"]): boolean {
  return STATUS_REAGENDAVEIS.some((permitido) => permitido === status)
}

export function ReagendarPedidoBotao({ pedido }: ReagendarPedidoBotaoProps) {
  const router = useRouter()
  const [aberto, setAberto] = useState(false)
  const [atualizando, startTransition] = useTransition()

  if (!podeReagendar(pedido.status)) return null

  function handleReagendado(dataEntrega: string) {
    setAberto(false)
    startTransition(() => {
      if (dataEntrega === pedido.dataEntrega) return router.refresh()
      router.push(`/pedidos?data=${dataEntrega}`, { scroll: false })
    })
  }

  return (
    <>
      <Button
        type="button"
        size="sm"
        variant="outline"
        className="h-9 w-full gap-1.5 text-xs sm:h-7"
        onClick={() => setAberto(true)}
        disabled={atualizando}
        aria-label={`Reagendar pedido #${pedido.numero}`}
      >
        <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
        Reagendar
      </Button>

      <ReagendarPedidoDialog
        open={aberto}
        onOpenChange={setAberto}
        pedido={pedido}
        onReagendado={handleReagendado}
      />
    </>
  )
}
