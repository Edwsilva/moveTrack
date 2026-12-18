import { describe, expect, it } from "vitest"
import type { Motorista, PedidoCompleto, StatusPedido } from "@/lib/types"
import { agruparViagensPorMotorista } from "./pedido.motoristas"

const MOTORISTA_A: Motorista = {
  id: "motorista-a",
  nome: "Motorista A",
  iniciais: "MA",
  cor: "#111111",
}

const MOTORISTA_B: Motorista = {
  id: "motorista-b",
  nome: "Motorista B",
  iniciais: "MB",
  cor: "#222222",
}

function pedido(id: string, status: StatusPedido, motorista?: Motorista): PedidoCompleto {
  return {
    id,
    numero: id,
    cliente: "Cliente",
    endereco: "Rua Teste",
    volumeLitros: 5000,
    itens: [],
    motorista,
    status,
    dataEntrega: "2026-12-18",
    atualizadoEm: "agora",
    urgente: false,
  }
}

describe("agruparViagensPorMotorista", () => {
  it("agrupa apenas viagens em andamento e finalizadas por motorista", () => {
    const grupos = agruparViagensPorMotorista(
      [MOTORISTA_A, MOTORISTA_B],
      [
        pedido("1", "em_andamento", MOTORISTA_A),
        pedido("2", "finalizado", MOTORISTA_A),
        pedido("3", "agendado", MOTORISTA_A),
        pedido("4", "cancelado", MOTORISTA_A),
        pedido("5", "novo", MOTORISTA_A),
        pedido("6", "finalizado", MOTORISTA_B),
        pedido("7", "em_andamento"),
      ],
    )

    expect(grupos).toHaveLength(2)
    expect(grupos[0].motorista.id).toBe("motorista-a")
    expect(grupos[0].emAndamento.map((p) => p.id)).toEqual(["1"])
    expect(grupos[0].finalizados.map((p) => p.id)).toEqual(["2"])
    expect(grupos[1].motorista.id).toBe("motorista-b")
    expect(grupos[1].emAndamento).toEqual([])
    expect(grupos[1].finalizados.map((p) => p.id)).toEqual(["6"])
  })

  it("mantém motoristas sem viagens com listas vazias", () => {
    const grupos = agruparViagensPorMotorista([MOTORISTA_A], [])

    expect(grupos).toEqual([
      { motorista: MOTORISTA_A, emAndamento: [], finalizados: [] },
    ])
  })

  it("inclui motorista que aparece em viagem mesmo fora da lista de ativos", () => {
    const grupos = agruparViagensPorMotorista(
      [],
      [pedido("1", "em_andamento", MOTORISTA_B)],
    )

    expect(grupos).toHaveLength(1)
    expect(grupos[0].motorista).toEqual(MOTORISTA_B)
    expect(grupos[0].emAndamento.map((p) => p.id)).toEqual(["1"])
  })
})
