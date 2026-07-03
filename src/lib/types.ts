export type StatusPedido = "novo" | "em_andamento" | "finalizado" | "agendado"

export interface Pedido {
  id: string
  status: StatusPedido
  created_at: string
}
