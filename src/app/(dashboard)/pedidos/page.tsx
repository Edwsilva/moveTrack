"use client";

import { useState, useMemo } from "react";
import {
  CalendarX,
  Plus,
  Search,
  SlidersHorizontal,
  ShoppingCart,
  Truck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { KanbanColuna } from "./_components/kanban-coluna";
import { NavDatas } from "./_components/nav-datas";
import { PEDIDOS_MOCK } from "./_data/mock";
import type { DiaNav } from "./_components/nav-datas";

type AbaAtiva = "pedidos" | "motoristas";

function toLocalDateStr(date: Date): string {
  return date.toISOString().split("T")[0];
}

// function buildDias(pedidos: typeof PEDIDOS_MOCK): DiaNav[] {
//   const hoje = new Date();
//   const hojeStr = toLocalDateStr(hoje);

//   const dias: { offset: number; abrev: string }[] = [
//     { offset: -1, abrev: "ONTEM" },
//     { offset: 0, abrev: "HOJE" },
//     { offset: 1, abrev: "AMANHÃ" },
//     { offset: 2, abrev: "DOM" },
//     { offset: 3, abrev: "SEG" },
//   ];

//   return dias.map(({ offset, abrev }) => {
//     const d = new Date(hoje);
//     d.setDate(d.getDate() + offset);
//     const data = toLocalDateStr(d);
//     const total = pedidos.filter((p) => p.dataEntrega === data).length;
//     return { label: abrev, data, abrev, total, isHoje: data === hojeStr };
//   });
// }
function buildDias(pedidos: typeof PEDIDOS_MOCK): DiaNav[] {
  console.log("========================================");
  console.log("🚀 buildDias() iniciada");
  console.log("Pedidos recebidos:", pedidos);

  const hoje = new Date();
  const hojeStr = toLocalDateStr(hoje);

  console.log("Data atual (Date):", hoje);
  console.log("Hoje formatado:", hojeStr);

  const diasSemana = ["DOM", "SEG", "TER", "QUA", "QUI", "SEX", "SÁB"];

  const offsets = [-1, 0, 1, 2, 3];

  return offsets.map((offset) => {
    const d = new Date(hoje);
    d.setDate(d.getDate() + offset);
    console.log(`Calculando dia com offset ${offset}:`, d);
    const data = toLocalDateStr(d);
    console.log(`Data calculada para offset ${offset}:`, data);
    let label: string;

    if (offset === -1) {
      label = "ONTEM";
    } else if (offset === 0) {
      label = "HOJE";
    } else if (offset === 1) {
      label = "AMANHÃ";
    } else {
      label = diasSemana[d.getDay()];
    }

    const total = pedidos.filter((p) => p.dataEntrega === data).length;
    console.log(`Dia: ${label}, Data: ${data}, Total pedidos: ${total}`);
    return {
      label,
      data,
      abrev: label,
      total,
      isHoje: data === hojeStr,
    };
  });
}

export default function PedidosPage() {
  const hoje = toLocalDateStr(new Date());
  const [dataSelecionada, setDataSelecionada] = useState(hoje);
  const [abaAtiva, setAbaAtiva] = useState<AbaAtiva>("pedidos");
  const [busca, setBusca] = useState("");

  const dias = useMemo(() => buildDias(PEDIDOS_MOCK), []);
  console.log("Dias construídos:", dias);

  const pedidosDia = useMemo(
    () => PEDIDOS_MOCK.filter((p) => p.dataEntrega === dataSelecionada),
    [dataSelecionada],
  );

  const agendados = pedidosDia.filter(
    (p) => p.status === "agendado" || p.status === "novo",
  );
  const emAndamento = pedidosDia.filter((p) => p.status === "em_andamento");
  const finalizados = pedidosDia.filter((p) => p.status === "finalizado");
  const cancelados = pedidosDia.filter((p) => p.status === "cancelado");

  const dataFormatada = new Date(
    dataSelecionada + "T12:00:00",
  ).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });

  return (
    <div className="flex h-full flex-col gap-4">
      {/* Barra superior */}
      <div className="flex items-center gap-2">
        {/* Esquerda: abas Pedidos / Motoristas */}
        <div className="flex shrink-0 items-center gap-1 rounded-lg border bg-muted/40 p-1">
          <button
            onClick={() => setAbaAtiva("pedidos")}
            className={cn(
              "flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
              abaAtiva === "pedidos"
                ? "bg-foreground text-background shadow-sm"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <ShoppingCart className="h-4 w-4" />
            <span className="hidden sm:inline">Pedidos</span>
          </button>
          <button
            onClick={() => setAbaAtiva("motoristas")}
            className={cn(
              "flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
              abaAtiva === "motoristas"
                ? "bg-foreground text-background shadow-sm"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Truck className="h-4 w-4" />
            <span className="hidden sm:inline">Motoristas</span>
          </button>
        </div>

        {/* Centro: datas */}
        <div className="flex flex-1 justify-center">
          <NavDatas
            dias={dias}
            dataSelecionada={dataSelecionada}
            onSelect={setDataSelecionada}
          />
        </div>

        {/* Direita: busca + filtro + novo */}
        <div className="flex shrink-0 items-center gap-2">
          <div className="relative hidden sm:block">
            <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Buscar pedidos..."
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              className="h-8 w-44 pl-8 text-sm"
            />
          </div>
          <Button
            size="icon"
            variant="outline"
            className="h-8 w-8 shrink-0"
            aria-label="Filtros"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
          </Button>
          <Button size="sm" className="shrink-0 gap-1.5">
            <Plus className="h-4 w-4" />
            <span className="hidden md:inline">Novo Pedido</span>
          </Button>
        </div>
      </div>

      {/* Kanban 4 colunas */}
      <div className="grid flex-1 grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <KanbanColuna
          titulo={`Agendados para ${dataFormatada}`}
          pedidos={agendados}
          total={agendados.length}
          variant="agendado"
          emptyIcon={
            <CalendarX className="h-10 w-10 text-muted-foreground/40" />
          }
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
          emptyIcon={
            <CalendarX className="h-10 w-10 text-muted-foreground/40" />
          }
          emptyLabel="Nenhum pedido em andamento"
        />

        <KanbanColuna
          titulo="Finalizados"
          pedidos={finalizados}
          total={finalizados.length}
          variant="finalizado"
          emptyIcon={
            <CalendarX className="h-10 w-10 text-muted-foreground/40" />
          }
          emptyLabel="Nenhum pedido finalizado"
        />

        <KanbanColuna
          titulo="Cancelados"
          pedidos={cancelados}
          total={cancelados.length}
          variant="cancelado"
          emptyIcon={
            <CalendarX className="h-10 w-10 text-muted-foreground/40" />
          }
          emptyLabel="Nenhum pedido cancelado"
        />
      </div>
    </div>
  );
}
