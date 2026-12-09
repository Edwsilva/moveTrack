import { z } from "zod"
import { hojeISO } from "./datas"

export const STATUS_REAGENDAVEIS = ["novo", "agendado"] as const

export const reagendamentoSchema = z.object({
  dataEntrega: z.iso
    .date({ error: "Informe a nova data de entrega" })
    .refine((data) => data >= hojeISO(), "A data não pode estar no passado"),
  horaEntrega: z.union([z.iso.time({ error: "Hora inválida" }), z.literal("")]).optional(),
})

export type ReagendamentoInput = z.infer<typeof reagendamentoSchema>
