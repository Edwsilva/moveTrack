import { describe, expect, it } from "vitest"
import { novoPedidoSchema } from "./pedido.schema"

const UUID_VALIDO = "11111111-1111-4111-8111-111111111111"

function pedidoValido(overrides: Record<string, unknown> = {}) {
  return {
    modoAgendamento: "futuro",
    clienteId: UUID_VALIDO,
    dataEntrega: "2099-12-31",
    endereco: "Rua Teste, 100",
    tipo: "ENTREGA",
    quantidade: 10,
    volumeLitros: 100,
    urgente: false,
    ...overrides,
  }
}

describe("novoPedidoSchema (motorista e veículo)", () => {
  it("aceita pedido sem motorista e sem veículo", () => {
    expect(novoPedidoSchema.safeParse(pedidoValido()).success).toBe(true)
  })

  it("aceita pedido com motorista e veículo", () => {
    expect(
      novoPedidoSchema.safeParse(
        pedidoValido({ motoristaId: UUID_VALIDO, veiculoId: UUID_VALIDO }),
      ).success,
    ).toBe(true)
  })

  it("rejeita pedido com motorista e sem veículo", () => {
    const resultado = novoPedidoSchema.safeParse(pedidoValido({ motoristaId: UUID_VALIDO }))
    expect(resultado.success).toBe(false)
    if (!resultado.success) {
      expect(resultado.error.issues[0]?.path).toEqual(["veiculoId"])
    }
  })
})
