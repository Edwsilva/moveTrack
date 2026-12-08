"use client"

import { useState } from "react"
import { toast } from "sonner"
import type { NovoPedidoInput } from "../_domain/pedido.schema"

interface RespostaCriarPedido {
  success?: boolean
  error?: string
  details?: string
  pedido?: { id: string; numero: number }
}

async function lerResposta(response: Response): Promise<RespostaCriarPedido> {
  try {
    return (await response.json()) as RespostaCriarPedido
  } catch {
    return {}
  }
}

export function useCriarPedido() {
  const [salvando, setSalvando] = useState(false)

  async function criarPedido(input: NovoPedidoInput): Promise<boolean> {
    setSalvando(true)

    try {
      const response = await fetch("/api/pedidos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      })
      const resultado = await lerResposta(response)

      if (!response.ok) {
        toast.error(resultado.error ?? "Erro ao cadastrar pedido", {
          description: resultado.details,
        })
        return false
      }

      toast.success(`Pedido #${resultado.pedido?.numero ?? ""} cadastrado com sucesso!`)
      return true
    } catch {
      toast.error("Não foi possível conectar ao servidor. Tente novamente.")
      return false
    } finally {
      setSalvando(false)
    }
  }

  return { criarPedido, salvando }
}
