import { describe, expect, it } from "vitest"
import { gerarSenhaTemporaria } from "@/lib/auth-utils"

describe("gerarSenhaTemporaria", () => {
  it("gera senha com o tamanho padrão", () => {
    expect(gerarSenhaTemporaria()).toHaveLength(10)
  })

  it("respeita o tamanho pedido", () => {
    expect(gerarSenhaTemporaria(16)).toHaveLength(16)
  })

  it("não usa caracteres ambíguos", () => {
    for (let i = 0; i < 50; i++) {
      expect(gerarSenhaTemporaria()).not.toMatch(/[0O1lI]/)
    }
  })

  it("usa apenas caracteres do alfabeto", () => {
    for (let i = 0; i < 50; i++) {
      expect(gerarSenhaTemporaria()).toMatch(
        /^[ABCDEFGHJKMNPQRSTUVWXYZ23456789abcdefghijkmnopqrstuvwxyz]+$/
      )
    }
  })

  it("gera senhas distintas", () => {
    const senhas = new Set(
      Array.from({ length: 100 }, () => gerarSenhaTemporaria())
    )

    expect(senhas.size).toBe(100)
  })
})
