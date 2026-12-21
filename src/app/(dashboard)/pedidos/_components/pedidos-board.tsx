"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CalendarX, Plus, SearchX, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { PedidoCompleto } from "@/lib/types";
import { formatarDataBR, type DiaNavegacao } from "../_domain/datas";
import {
  agruparPorColuna,
  filtrarPedidos,
  viagensRealocaveis,
} from "../_domain/pedido.filters";
import { agruparViagensPorMotorista } from "../_domain/pedido.motoristas";
import type { OpcaoMotorista, OpcoesNovoPedido } from "../_domain/pedido.types";
import { AbasPedidos, type AbaPedidos } from "./abas-pedidos";
import { AgendadosFuturosSheet } from "./agendados-futuros-sheet";
import { BuscaPedidos } from "./busca-pedidos";
import { KanbanColuna } from "./kanban-coluna";
import { NavDatas } from "./nav-datas";
import { NovoPedidoDialog } from "./novo-pedido-dialog";
import { PriorizarPedidoDialog } from "./priorizar-pedido-dialog";
import { ViagensMotoristas } from "./viagens-motoristas";

interface PedidosBoardProps {
  pedidosDoDia: PedidoCompleto[];
  dias: DiaNavegacao[];
  dataSelecionada: string;
  hoje: string;
  agendadosFuturos: PedidoCompleto[];
  opcoes: OpcoesNovoPedido;
  motoristas: OpcaoMotorista[];
}

export function PedidosBoard({
  pedidosDoDia,
  dias,
  dataSelecionada,
  hoje,
  agendadosFuturos,
  opcoes,
  motoristas,
}: PedidosBoardProps) {
  const router = useRouter();
  const [carregando, startTransition] = useTransition();
  const [abaAtiva, setAbaAtiva] = useState<AbaPedidos>("pedidos");
  const [busca, setBusca] = useState("");
  const [novoPedidoAberto, setNovoPedidoAberto] = useState(false);
  const [pedidoUrgente, setPedidoUrgente] = useState<PedidoCompleto | null>(
    null,
  );

  const colunas = useMemo(
    () => agruparPorColuna(filtrarPedidos(pedidosDoDia, busca)),
    [pedidosDoDia, busca],
  );
  const gruposMotoristas = useMemo(
    () =>
      agruparViagensPorMotorista(
        motoristas,
        filtrarPedidos(pedidosDoDia, busca),
      ),
    [motoristas, pedidosDoDia, busca],
  );
  const viagensEmAndamento = viagensRealocaveis(pedidosDoDia);

  const dataFormatada = formatarDataBR(dataSelecionada);
  const buscando = busca.trim().length > 0;
  const iconeVazio = buscando ? SearchX : CalendarX;
  const emptyIcon = <IconeVazio icone={iconeVazio} />;

  function selecionarData(data: string) {
    startTransition(() =>
      router.push(`/pedidos?data=${data}`, { scroll: false }),
    );
  }

  function handlePedidoCriado(dataEntrega: string) {
    setNovoPedidoAberto(false);
    if (dataEntrega !== dataSelecionada) return selecionarData(dataEntrega);
    startTransition(() => router.refresh());
  }

  function handlePriorizacaoAberta(open: boolean) {
    if (!open) setPedidoUrgente(null);
  }

  function handlePedidoPriorizado() {
    setPedidoUrgente(null);
    startTransition(() => router.refresh());
  }

  const botaoNovoPedidoVazio = buscando ? undefined : (
    <Button
      size="sm"
      className="mt-1 h-10 gap-1.5 sm:h-8"
      onClick={() => setNovoPedidoAberto(true)}
    >
      <Plus className="h-4 w-4" aria-hidden="true" />
      Novo Pedido
    </Button>
  );

  return (
    <div className="flex h-full flex-col gap-4" aria-busy={carregando}>
      <div className="flex flex-wrap items-center gap-2 lg:flex-nowrap">
        <AbasPedidos ativa={abaAtiva} onChange={setAbaAtiva} />

        <div className="order-last flex w-full justify-start lg:order-none lg:flex-1 lg:justify-center">
          <NavDatas
            dias={dias}
            dataSelecionada={dataSelecionada}
            onSelect={selecionarData}
          />
        </div>

        <div className="ml-auto flex min-w-0 flex-1 flex-wrap items-center gap-2 sm:flex-nowrap sm:flex-none">
          <BuscaPedidos valor={busca} onChange={setBusca} />
          <AgendadosFuturosSheet
            pedidos={agendadosFuturos}
            onSelecionarData={selecionarData}
          />
          <Button
            size="icon"
            variant="outline"
            className="h-10 w-10 shrink-0 sm:h-8 sm:w-8"
            aria-label="Filtros"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
          </Button>
          <Button
            size="sm"
            className="h-10 shrink-0 gap-1.5 sm:h-8"
            onClick={() => setNovoPedidoAberto(true)}
            aria-label="Novo Pedido"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span className="hidden md:inline">Novo Pedido</span>
          </Button>
        </div>
      </div>

      {abaAtiva === "motoristas" ? (
        <ViagensMotoristas
          grupos={gruposMotoristas}
          pedidosDoDia={pedidosDoDia}
          opcoes={opcoes}
        />
      ) : (
        <div className="grid flex-1 grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          <KanbanColuna
            titulo={`Agendados para ${dataFormatada}`}
            pedidos={colunas.agendado}
            total={colunas.agendado.length}
            variant="agendado"
            pedidosDoDia={pedidosDoDia}
            emptyIcon={emptyIcon}
            emptyLabel={
              buscando ? "Nenhum pedido encontrado" : "Nenhum pedido agendado"
            }
            emptySubLabel={
              buscando
                ? undefined
                : `Não há pedidos agendados para ${dataFormatada}`
            }
            emptyAction={botaoNovoPedidoVazio}
            onPriorizar={setPedidoUrgente}
            opcoes={opcoes}
          />
          <KanbanColuna
            titulo="Em Andamento"
            pedidos={colunas.em_andamento}
            total={colunas.em_andamento.length}
            variant="em_andamento"
            pedidosDoDia={pedidosDoDia}
            opcoes={opcoes}
            emptyIcon={emptyIcon}
            emptyLabel={
              buscando
                ? "Nenhum pedido encontrado"
                : "Nenhum pedido em andamento"
            }
          />
          <KanbanColuna
            titulo="Finalizados"
            pedidos={colunas.finalizado}
            total={colunas.finalizado.length}
            variant="finalizado"
            opcoes={opcoes}
            emptyIcon={emptyIcon}
            emptyLabel={
              buscando ? "Nenhum pedido encontrado" : "Nenhum pedido finalizado"
            }
          />
          <KanbanColuna
            titulo="Cancelados"
            pedidos={colunas.cancelado}
            total={colunas.cancelado.length}
            variant="cancelado"
            opcoes={opcoes}
            emptyIcon={emptyIcon}
            emptyLabel={
              buscando ? "Nenhum pedido encontrado" : "Nenhum pedido cancelado"
            }
          />
        </div>
      )}

      <NovoPedidoDialog
        open={novoPedidoAberto}
        onOpenChange={setNovoPedidoAberto}
        dataInicial={dataSelecionada}
        hoje={hoje}
        opcoes={opcoes}
        onCriado={handlePedidoCriado}
      />

      <PriorizarPedidoDialog
        pedidoUrgente={pedidoUrgente}
        viagensEmAndamento={viagensEmAndamento}
        onOpenChange={handlePriorizacaoAberta}
        onPriorizado={handlePedidoPriorizado}
      />
    </div>
  );
}

function IconeVazio({ icone: Icone }: { icone: typeof CalendarX }) {
  return (
    <Icone className="h-10 w-10 text-muted-foreground/40" aria-hidden="true" />
  );
}
