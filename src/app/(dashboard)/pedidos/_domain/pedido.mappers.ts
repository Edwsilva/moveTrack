import { formatDistanceToNow } from "date-fns"
import { ptBR } from "date-fns/locale"
import type { PedidoCompleto } from "@/lib/types"
import type { OpcaoCliente, PedidoRow } from "./pedido.types"

export function mapPedidoRow(row: PedidoRow): PedidoCompleto {
  return {
    id: row.id,
    numero: String(row.numero),
    cliente: row.cliente?.nome ?? "Cliente removido",
    endereco: row.endereco,
    complemento: row.complemento ?? undefined,
    distanciaKm: row.distancia_km ?? undefined,
    volumeLitros: row.volume_litros ?? 0,
    itens: row.itens.map((item) => ({
      tipo: item.tipo,
      quantidade: item.quantidade,
      volumeLitros: item.volume_litros,
    })),
    motorista: row.motorista ?? undefined,
    status: row.status,
    dataEntrega: row.data_entrega ?? "",
    horaEntrega: row.hora_entrega?.slice(0, 5) ?? undefined,
    atualizadoEm: formatDistanceToNow(new Date(row.updated_at), {
      addSuffix: true,
      locale: ptBR,
    }),
    reagendamentos: row.reagendamentos ?? undefined,
    observacao: row.observacao ?? undefined,
    motivoCancelamento: row.motivo_cancelamento ?? undefined,
    urgente: row.urgente ?? false,
  }
}

export function enderecoDoCliente(cliente: OpcaoCliente): string {
  return [cliente.endereco, cliente.numero].filter(Boolean).join(", ")
}
