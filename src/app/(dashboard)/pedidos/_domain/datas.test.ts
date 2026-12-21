import { describe, expect, it } from "vitest"
import { intervaloNavegacao, montarDiasNavegacao } from "./datas"

describe("intervaloNavegacao", () => {
  it("cria a janela ao redor da data de referência", () => {
    expect(intervaloNavegacao("2026-12-01")).toEqual({
      inicio: "2026-11-30",
      fim: "2026-12-04",
    })
  })
})

describe("montarDiasNavegacao", () => {
  it("monta os cinco dias ao redor da data selecionada", () => {
    const dias = montarDiasNavegacao("2026-12-01", {
      "2026-11-30": 4,
      "2026-12-01": 1,
      "2026-12-03": 2,
    })

    expect(
      dias.map(({ data, abrev, total }) => ({ data, abrev, total })),
    ).toEqual([
      { data: "2026-11-30", abrev: "ONTEM", total: 4 },
      { data: "2026-12-01", abrev: "HOJE", total: 1 },
      { data: "2026-12-02", abrev: "AMANHÃ", total: 0 },
      { data: "2026-12-03", abrev: "QUI", total: 2 },
      { data: "2026-12-04", abrev: "SEX", total: 0 },
    ])
  })
})
