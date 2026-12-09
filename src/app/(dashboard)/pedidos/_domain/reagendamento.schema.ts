import { z } from "zod"

export const STATUS_REAGENDAVEIS = ["novo", "agendado"] as const

export const reagendamentoSchema = z.object({
  dataEntrega: z.iso.date({ error: "Informe a nova data de entrega" }),
  horaEntrega: z.union([z.iso.time({ error: "Hora inválida" }), z.literal("")]).optional(),
})

export type ReagendamentoInput = z.infer<typeof reagendamentoSchema>
