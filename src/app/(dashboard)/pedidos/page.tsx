"use client"

import { useState, useMemo } from "react"
import { CalendarX, Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { KanbanColuna } from "./_components/kanban-coluna"
import { NavDatas } from "./_components/nav-datas"
import { PEDIDOS_MOCK } from "./_data/mock"
import type { DiaNav } from "./_components/nav-datas"

function toLocalDateStr(date: Date): string {
  return date.toISOString().split("T")[0]
}

function buildDias(pedidos: typeof PEDIDOS_MOCK): DiaNav[] {
  const hoje = new Date()
  const hojeStr = toLocalDateStr(hoje)

  const dias: { offset: number; abrev: string }[] = [
    { offset: -1, abrev: "ONTEM" },
    { offset: 0, abrev: "HOJE" },
    { offset: 1, abrev: "AMANHÃ" },
    { offset: 2, abrev: "DOM" },
    { offset: 3, abrev: "SEG" },
  ]

  return dias.map(({ offset, abrev }) => {
    const d = new Date(hoje)
    d.setDate(d.getDate() + offset)
    const data = toLocalDateStr(d)
    const total = pedidos.filter((p) => p.dataEntrega === data).length
    return { label: abrev, data, abrev, total, isHoje: data === hojeStr }
  })
}

export default function PedidosPage() {
  const hoje = toLocalDateStr(new Date())
  const [dataSelecionada, setDataSelecionada] = useState(hoje)

  const dias = useMemo(() => buildDias(PEDIDOS_MOCK), [])

  const pedidosDia = useMemo(
    () => PEDIDOS_MOCK.filter((p) => p.dataEntrega === dataSelecionada),
    [dataSelecionada],
  )

  const agendados = pedidosDia.filter((p) => p.status === "agendado" || p.status === "novo")
  const emAndamento = pedidosDia.filter((p) => p.status === "em_andamento")
  const finalizados = pedidosDia.filter((p) => p.status === "finalizado")
  const cancelados = pedidosDia.filter((p) => p.status === "cancelado")

  const dataFormatada = new Date(dataSelecionada + "T12:00:00").toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  })

  return (
    <div className="flex h-full flex-col gap-4">
      {/* Barra de datas */}
      <div className="flex items-center gap-2">
        <div className="flex flex-1 justify-center">
          <NavDatas
            dias={dias}
            dataSelecionada={dataSelecionada}
            onSelect={setDataSelecionada}
          />
        </div>
        <Button size="sm" className="shrink-0 gap-1.5">
          <Plus className="h-4 w-4" />
          <span className="hidden sm:inline">Novo Pedido</span>
        </Button>
      </div>

      {/* Kanban 4 colunas */}
      <div className="grid flex-1 grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <KanbanColuna
          titulo={`Agendados para ${dataFormatada}`}
          pedidos={agendados}
          total={agendados.length}
          variant="agendado"
          emptyIcon={<CalendarX className="h-10 w-10 text-muted-foreground/40" />}
          emptyLabel="Nenhum pedido agendado"
          emptySubLabel={`Não há pedidos agendados para ${dataFormatada}`}
          emptyAction={
            <Button size="sm" variant="default" className="mt-1 gap-1.5">
              <Plus className="h-4 w-4" />
            </Button>
          }
        />

        <KanbanColuna
          titulo="Em Andamento"
          pedidos={emAndamento}
          total={emAndamento.length}
          variant="em_andamento"
          emptyIcon={<CalendarX className="h-10 w-10 text-muted-foreground/40" />}
          emptyLabel="Nenhum pedido em andamento"
        />

        <KanbanColuna
          titulo="Finalizados"
          pedidos={finalizados}
          total={finalizados.length}
          variant="finalizado"
          emptyIcon={<CalendarX className="h-10 w-10 text-muted-foreground/40" />}
          emptyLabel="Nenhum pedido finalizado"
        />

        <KanbanColuna
          titulo="Cancelados"
          pedidos={cancelados}
          total={cancelados.length}
          variant="cancelado"
          emptyIcon={<CalendarX className="h-10 w-10 text-muted-foreground/40" />}
          emptyLabel="Nenhum pedido cancelado"
        />
      </div>
    </div>
  )
}
