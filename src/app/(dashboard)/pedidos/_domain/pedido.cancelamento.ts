import { z } from "zod"
import type { PedidoCompleto, StatusPedido } from "@/lib/types"

export const STATUS_CANCELAVEIS = ["novo", "agendado", "em_andamento"] as const satisfies readonly StatusPedido[]
export const STATUS_REATRIBUIVEIS = ["novo", "agendado"] as const satisfies readonly StatusPedido[]

export function podeCancelar(status: StatusPedido): boolean {
  return (STATUS_CANCELAVEIS as readonly StatusPedido[]).includes(status)
}

function podeReatribuir(status: StatusPedido): boolean {
  return (STATUS_REATRIBUIVEIS as readonly StatusPedido[]).includes(status)
}

export function viagensParaReatribuir(
  pedidos: PedidoCompleto[],
  cancelado: Pick<PedidoCompleto, "id" | "motorista">,
): PedidoCompleto[] {
  if (!cancelado.motorista) return []

  const motoristaId = cancelado.motorista.id
  return pedidos.filter(
    (pedido) =>
      pedido.id !== cancelado.id &&
      podeReatribuir(pedido.status) &&
      pedido.motorista?.id !== motoristaId,
  )
}

export const cancelarPedidoSchema = z.object({
  motivo: z
    .string()
    .trim()
    .min(3, "Informe o motivo do cancelamento")
    .max(500, "Máximo de 500 caracteres"),
  novaViagemId: z.uuid({ error: "Viagem inválida" }).optional(),
})

export type CancelarPedidoInput = z.infer<typeof cancelarPedidoSchema>
