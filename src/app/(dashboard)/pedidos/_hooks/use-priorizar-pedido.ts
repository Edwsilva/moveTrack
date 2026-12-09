"use client"

import { useState } from "react"
import { toast } from "sonner"
import type { PriorizarPedidoInput } from "../_domain/pedido.schema"

interface RespostaPriorizarPedido {
  success?: boolean
  error?: string
  details?: string
  pedidoUrgenteNumero?: number
  pedidoReagendadoNumero?: number
}

async function lerResposta(response: Response): Promise<RespostaPriorizarPedido> {
  try {
    return (await response.json()) as RespostaPriorizarPedido
  } catch {
    return {}
  }
}

export function usePriorizarPedido() {
  const [priorizando, setPriorizando] = useState(false)

  async function priorizarPedido(
    pedidoUrgenteId: string,
    input: PriorizarPedidoInput,
  ): Promise<boolean> {
    setPriorizando(true)

    try {
      const response = await fetch(`/api/pedidos/${pedidoUrgenteId}/priorizar`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      })
      const resultado = await lerResposta(response)

      if (!response.ok) {
        toast.error(resultado.error ?? "Erro ao priorizar pedido", {
          description: resultado.details,
        })
        return false
      }

      toast.success(`Pedido #${resultado.pedidoUrgenteNumero ?? ""} priorizado!`, {
        description: `O pedido #${resultado.pedidoReagendadoNumero ?? ""} voltou para agendado sem motorista.`,
      })
      return true
    } catch {
      toast.error("Não foi possível conectar ao servidor. Tente novamente.")
      return false
    } finally {
      setPriorizando(false)
    }
  }

  return { priorizarPedido, priorizando }
}
