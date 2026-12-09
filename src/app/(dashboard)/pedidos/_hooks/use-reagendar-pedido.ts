"use client"

import { useState } from "react"
import { toast } from "sonner"
import type { ReagendamentoInput } from "../_domain/reagendamento.schema"

interface RespostaReagendar {
  error?: string
  details?: string
  pedido?: { id: string; numero: number; data_entrega: string }
}

async function lerResposta(response: Response): Promise<RespostaReagendar> {
  try {
    return (await response.json()) as RespostaReagendar
  } catch {
    return {}
  }
}

export function useReagendarPedido() {
  const [salvando, setSalvando] = useState(false)

  async function reagendarPedido(pedidoId: string, input: ReagendamentoInput): Promise<boolean> {
    setSalvando(true)

    try {
      const response = await fetch(`/api/pedidos/${pedidoId}/agendamento`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      })
      const resultado = await lerResposta(response)

      if (!response.ok) {
        toast.error(resultado.error ?? "Erro ao reagendar pedido", {
          description: resultado.details,
        })
        return false
      }

      toast.success(`Pedido #${resultado.pedido?.numero ?? ""} reagendado com sucesso!`)
      return true
    } catch {
      toast.error("Não foi possível conectar ao servidor. Tente novamente.")
      return false
    } finally {
      setSalvando(false)
    }
  }

  return { reagendarPedido, salvando }
}
