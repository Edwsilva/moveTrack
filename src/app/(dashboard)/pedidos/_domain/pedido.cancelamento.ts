import { z } from "zod"
import type { StatusPedido } from "@/lib/types"

export const STATUS_CANCELAVEIS = ["novo", "agendado", "em_andamento"] as const satisfies readonly StatusPedido[]

export function podeCancelar(status: StatusPedido): boolean {
  return (STATUS_CANCELAVEIS as readonly StatusPedido[]).includes(status)
}

export const cancelarPedidoSchema = z.object({
  motivo: z
    .string()
    .trim()
    .min(3, "Informe o motivo do cancelamento")
    .max(500, "Máximo de 500 caracteres"),
})

export type CancelarPedidoInput = z.infer<typeof cancelarPedidoSchema>
