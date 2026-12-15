"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { MoreVertical, XCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import type { PedidoCompleto } from "@/lib/types"
import { podeCancelar, viagensParaReatribuir } from "../_domain/pedido.cancelamento"
import { CancelarPedidoDialog } from "./cancelar-pedido-dialog"

interface PedidoAcoesProps {
  pedido: Pick<PedidoCompleto, "id" | "numero" | "cliente" | "status" | "motorista">
  pedidosDoDia: PedidoCompleto[]
}

export function PedidoAcoes({ pedido, pedidosDoDia }: PedidoAcoesProps) {
  const router = useRouter()
  const [, startTransition] = useTransition()
  const [cancelarAberto, setCancelarAberto] = useState(false)

  if (!podeCancelar(pedido.status)) return null

  function handleCancelado() {
    setCancelarAberto(false)
    startTransition(() => router.refresh())
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            size="icon"
            variant="ghost"
            className="h-9 w-9 shrink-0 sm:h-8 sm:w-8"
            aria-label={`Ações do pedido #${pedido.numero}`}
          >
            <MoreVertical className="h-3.5 w-3.5" aria-hidden="true" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem
            className="gap-2 text-destructive focus:text-destructive"
            onSelect={() => setCancelarAberto(true)}
          >
            <XCircle className="h-4 w-4" aria-hidden="true" />
            Cancelar pedido
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <CancelarPedidoDialog
        open={cancelarAberto}
        onOpenChange={setCancelarAberto}
        pedidoId={pedido.id}
        numero={pedido.numero}
        cliente={pedido.cliente}
        motorista={pedido.motorista}
        viagensDisponiveis={viagensParaReatribuir(pedidosDoDia, pedido)}
        onCancelado={handleCancelado}
      />
    </>
  )
}
