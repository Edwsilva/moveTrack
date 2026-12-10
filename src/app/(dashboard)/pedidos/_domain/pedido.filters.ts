import type { PedidoCompleto, StatusPedido } from "@/lib/types"

export type ColunaKanban = "agendado" | "em_andamento" | "finalizado" | "cancelado"

const COLUNA_POR_STATUS: Record<StatusPedido, ColunaKanban> = {
  novo: "agendado",
  agendado: "agendado",
  em_andamento: "em_andamento",
  finalizado: "finalizado",
  cancelado: "cancelado",
}

function normalizar(texto: string): string {
  return texto.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim()
}

function textoPesquisavel(pedido: PedidoCompleto): string {
  return normalizar(
    [
      pedido.numero,
      pedido.cliente,
      pedido.endereco,
      pedido.complemento,
      pedido.observacao,
      pedido.motorista?.nome,
    ]
      .filter(Boolean)
      .join(" "),
  )
}

export function filtrarPedidos(pedidos: PedidoCompleto[], busca: string): PedidoCompleto[] {
  const termo = normalizar(busca.replace(/^#/, ""))
  if (!termo) return pedidos

  return pedidos.filter((pedido) => textoPesquisavel(pedido).includes(termo))
}

export function agruparPorColuna(
  pedidos: PedidoCompleto[],
): Record<ColunaKanban, PedidoCompleto[]> {
  const grupos: Record<ColunaKanban, PedidoCompleto[]> = {
    agendado: [],
    em_andamento: [],
    finalizado: [],
    cancelado: [],
  }

  for (const pedido of pedidos) {
    grupos[COLUNA_POR_STATUS[pedido.status]].push(pedido)
  }

  grupos.agendado = urgentesPrimeiro(grupos.agendado)

  return grupos
}

function urgentesPrimeiro(pedidos: PedidoCompleto[]): PedidoCompleto[] {
  return [...pedidos].sort((a, b) => Number(b.urgente) - Number(a.urgente))
}

export function podeSerPriorizado(pedido: PedidoCompleto): boolean {
  return pedido.urgente && COLUNA_POR_STATUS[pedido.status] === "agendado"
}

export function viagensRealocaveis(pedidos: PedidoCompleto[]): PedidoCompleto[] {
  return pedidos.filter((pedido) => pedido.status === "em_andamento" && pedido.motorista)
}

export function contarPorData(pedidos: PedidoCompleto[]): Record<string, number> {
  return pedidos.reduce<Record<string, number>>((acc, pedido) => {
    acc[pedido.dataEntrega] = (acc[pedido.dataEntrega] ?? 0) + 1
    return acc
  }, {})
}

export interface GrupoPorData {
  data: string
  pedidos: PedidoCompleto[]
}

export function agruparPorData(pedidos: PedidoCompleto[]): GrupoPorData[] {
  const grupos = new Map<string, PedidoCompleto[]>()

  for (const pedido of pedidos) {
    grupos.set(pedido.dataEntrega, [...(grupos.get(pedido.dataEntrega) ?? []), pedido])
  }

  return Array.from(grupos, ([data, itens]) => ({ data, pedidos: itens }))
}
