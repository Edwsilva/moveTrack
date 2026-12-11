import { describe, expect, it } from "vitest"
import {
  associarMotoristaSchema,
  podeAssociarMotorista,
  statusAoCriar,
} from "./pedido.atribuicao"

const UUID_VALIDO = "11111111-1111-4111-8111-111111111111"

describe("podeAssociarMotorista", () => {
  it("permite associar motorista a pedido agendado", () => {
    expect(podeAssociarMotorista("agendado")).toBe(true)
  })

  it("permite associar motorista a pedido novo", () => {
    expect(podeAssociarMotorista("novo")).toBe(true)
  })

  it("bloqueia pedido em andamento", () => {
    expect(podeAssociarMotorista("em_andamento")).toBe(false)
  })

  it("bloqueia pedido finalizado", () => {
    expect(podeAssociarMotorista("finalizado")).toBe(false)
  })

  it("bloqueia pedido cancelado", () => {
    expect(podeAssociarMotorista("cancelado")).toBe(false)
  })
})

describe("statusAoCriar", () => {
  it("cria o pedido em andamento quando há motorista", () => {
    expect(statusAoCriar(UUID_VALIDO)).toBe("em_andamento")
  })

  it("cria o pedido agendado sem motorista", () => {
    expect(statusAoCriar(null)).toBe("agendado")
    expect(statusAoCriar(undefined)).toBe("agendado")
  })
})

describe("associarMotoristaSchema", () => {
  it("aceita motorista com veículo", () => {
    expect(
      associarMotoristaSchema.safeParse({ motoristaId: UUID_VALIDO, veiculoId: UUID_VALIDO })
        .success,
    ).toBe(true)
  })

  it("rejeita quando o motorista não é informado", () => {
    expect(associarMotoristaSchema.safeParse({ veiculoId: UUID_VALIDO }).success).toBe(false)
  })

  it("rejeita quando o veículo não é informado", () => {
    const resultado = associarMotoristaSchema.safeParse({ motoristaId: UUID_VALIDO })
    expect(resultado.success).toBe(false)
  })

  it("rejeita motorista que não é um uuid", () => {
    expect(
      associarMotoristaSchema.safeParse({ motoristaId: "nao-e-uuid", veiculoId: UUID_VALIDO })
        .success,
    ).toBe(false)
  })
})
