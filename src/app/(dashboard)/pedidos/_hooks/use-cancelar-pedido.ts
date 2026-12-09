"use client"

import { useState } from "react"
import { toast } from "sonner"
import type { CancelarPedidoInput } from "../_domain/pedido.cancelamento"

interface RespostaCancelarPedido {
  success?: boolean
  error?: string
  details?: string
  pedido?: { id: string; numero: number }
}

async function lerResposta(response: Response): Promise<RespostaCancelarPedido> {
  try {
    return (await response.json()) as RespostaCancelarPedido
  } catch {
    return {}
  }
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

      toast.success(`Pedido #${resultado.pedido?.numero ?? ""} cancelado`)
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
