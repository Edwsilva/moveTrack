"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { UserPlus } from "lucide-react"
import { Button } from "@/components/ui/button"
import type { PedidoCompleto } from "@/lib/types"
import { podeAssociarMotorista } from "../_domain/pedido.atribuicao"
import type { OpcoesNovoPedido } from "../_domain/pedido.types"
import { AssociarMotoristaDialog } from "./associar-motorista-dialog"

interface AssociarMotoristaBotaoProps {
  pedido: Pick<PedidoCompleto, "id" | "numero" | "cliente" | "status" | "motorista">
  opcoes: OpcoesNovoPedido
}

export function AssociarMotoristaBotao({ pedido, opcoes }: AssociarMotoristaBotaoProps) {
  const router = useRouter()
  const [aberto, setAberto] = useState(false)
  const [, startTransition] = useTransition()

  if (!podeAssociarMotorista(pedido.status) || pedido.motorista) return null

  function handleAssociado() {
    setAberto(false)
    startTransition(() => router.refresh())
  }

  return (
    <>
      <Button
        type="button"
        size="sm"
        variant="default"
        className="h-9 w-full gap-1.5 text-xs sm:h-7"
        onClick={() => setAberto(true)}
        aria-label={`Associar motorista ao pedido #${pedido.numero}`}
      >
        <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
        Associar motorista
      </Button>

      <AssociarMotoristaDialog
        open={aberto}
        onOpenChange={setAberto}
        pedido={pedido}
        opcoes={opcoes}
        onAssociado={handleAssociado}
      />
    </>
  )
}
