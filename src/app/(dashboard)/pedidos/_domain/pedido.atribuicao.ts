import { z } from "zod"
import type { StatusPedido } from "@/lib/types"

export const STATUS_ATRIBUIVEIS = ["novo", "agendado"] as const satisfies readonly StatusPedido[]

export const associarMotoristaSchema = z.object({
  motoristaId: z.uuid({ error: "Selecione um motorista" }),
  veiculoId: z.uuid({ error: "Veículo inválido" }).optional(),
})

export type AssociarMotoristaInput = z.infer<typeof associarMotoristaSchema>

export function podeAssociarMotorista(status: StatusPedido): boolean {
  return (STATUS_ATRIBUIVEIS as readonly StatusPedido[]).includes(status)
}

export function statusAoCriar(motoristaId: string | null | undefined): "agendado" | "em_andamento" {
  return motoristaId ? "em_andamento" : "agendado"
}
