"use client"

import { useState } from "react"
import { toast } from "sonner"
import type { AssociarMotoristaInput } from "../_domain/pedido.atribuicao"

interface RespostaAssociar {
  error?: string
  details?: string
  pedido?: { id: string; numero: number; status: string }
}

async function lerResposta(response: Response): Promise<RespostaAssociar> {
  try {
    return (await response.json()) as RespostaAssociar
  } catch {
    return {}
  }
}

export function useAssociarMotorista() {
  const [salvando, setSalvando] = useState(false)

  async function associarMotorista(
    pedidoId: string,
    input: AssociarMotoristaInput,
  ): Promise<boolean> {
    setSalvando(true)

    try {
      const response = await fetch(`/api/pedidos/${pedidoId}/motorista`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      })
      const resultado = await lerResposta(response)

      if (!response.ok) {
        toast.error(resultado.error ?? "Erro ao associar motorista", {
          description: resultado.details,
        })
        return false
      }

      toast.success(`Pedido #${resultado.pedido?.numero ?? ""} está em andamento!`)
      return true
    } catch {
      toast.error("Não foi possível conectar ao servidor. Tente novamente.")
      return false
    } finally {
      setSalvando(false)
    }
  }

  return { associarMotorista, salvando }
}
