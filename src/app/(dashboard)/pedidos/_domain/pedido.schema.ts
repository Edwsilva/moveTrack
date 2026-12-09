import { z } from "zod"

export const TIPOS_ENTREGA = ["ENTREGA", "COLETA"] as const

const textoOpcional = (max: number) =>
  z.string().trim().max(max, `Máximo de ${max} caracteres`).optional()

export const novoPedidoSchema = z.object({
  clienteId: z.uuid({ error: "Selecione um cliente" }),
  dataEntrega: z.iso.date({ error: "Informe a data de entrega" }),
  horaEntrega: z.union([z.iso.time({ error: "Hora inválida" }), z.literal("")]).optional(),
  endereco: z.string().trim().min(5, "Informe o endereço de entrega"),
  complemento: textoOpcional(120),
  motoristaId: z.uuid({ error: "Motorista inválido" }).optional(),
  veiculoId: z.uuid({ error: "Veículo inválido" }).optional(),
  tipo: z.enum(TIPOS_ENTREGA, { error: "Selecione o tipo" }),
  quantidade: z
    .number({ error: "Informe a quantidade" })
    .int("Use um número inteiro")
    .min(1, "Mínimo de 1"),
  volumeLitros: z
    .number({ error: "Informe o volume" })
    .positive("O volume deve ser maior que zero"),
  observacao: textoOpcional(500),
  urgente: z.boolean(),
})

export type NovoPedidoInput = z.infer<typeof novoPedidoSchema>

export const priorizarPedidoSchema = z.object({
  pedidoEmAndamentoId: z.uuid({ error: "Selecione a viagem em andamento" }),
})

export type PriorizarPedidoInput = z.infer<typeof priorizarPedidoSchema>
