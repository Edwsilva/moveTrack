"use client"

import { useState } from "react"
import { toast } from "sonner"
import type { CancelarPedidoInput } from "../_domain/pedido.cancelamento"

interface PedidoResumo {
  id: string
  numero: number
}

interface RespostaCancelarPedido {
  success?: boolean
  error?: string
  details?: string
  pedido?: PedidoResumo
  novaViagem?: PedidoResumo | null
  aviso?: string
}

async function lerResposta(response: Response): Promise<RespostaCancelarPedido> {
  try {
    return (await response.json()) as RespostaCancelarPedido
  } catch {
    return {}
  }
}

function mensagemSucesso({ pedido, novaViagem }: RespostaCancelarPedido): string {
  const cancelado = `Pedido #${pedido?.numero ?? ""} cancelado`
  if (!novaViagem) return cancelado
  return `${cancelado}. Viagem #${novaViagem.numero} atribuída ao motorista.`
}

export function useCancelarPedido() {
  const [cancelando, setCancelando] = useState(false)

  async function cancelarPedido(pedidoId: string, input: CancelarPedidoInput): Promise<boolean> {
    setCancelando(true)

    try {
      const response = await fetch(`/api/pedidos/${pedidoId}/cancelar`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      })
      const resultado = await lerResposta(response)

      if (!response.ok) {
        toast.error(resultado.error ?? "Erro ao cancelar pedido", {
          description: resultado.details,
        })
        return false
      }

      toast.success(mensagemSucesso(resultado))
      if (resultado.aviso) toast.warning(resultado.aviso)
      return true
    } catch {
      toast.error("Não foi possível conectar ao servidor. Tente novamente.")
      return false
    } finally {
      setCancelando(false)
    }
  }

  return { cancelarPedido, cancelando }
}
