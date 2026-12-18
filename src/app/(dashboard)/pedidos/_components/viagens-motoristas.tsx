"use client"

import { CheckCircle2, Hourglass, Truck } from "lucide-react"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { cn } from "@/lib/utils"
import type { PedidoCompleto } from "@/lib/types"
import type { ViagensMotorista } from "../_domain/pedido.motoristas"
import type { OpcoesNovoPedido } from "../_domain/pedido.types"
import { PedidoCard } from "./pedido-card"

type VarianteSecao = "em_andamento" | "finalizado"

interface ViagensMotoristasProps {
  grupos: ViagensMotorista[]
  pedidosDoDia: PedidoCompleto[]
  opcoes: OpcoesNovoPedido
}

const ESTILOS_SECAO = {
  em_andamento: {
    header: "bg-amber-50 dark:bg-amber-950/30",
    badge: "bg-amber-500 text-white",
    border: "border-amber-100 dark:border-amber-900",
    iconColor: "text-amber-600",
    titulo: "Em Andamento",
    vazio: "Nenhuma viagem em andamento",
  },
  finalizado: {
    header: "bg-green-50 dark:bg-green-950/30",
    badge: "bg-green-500 text-white",
    border: "border-green-100 dark:border-green-900",
    iconColor: "text-green-600",
    titulo: "Finalizados",
    vazio: "Nenhuma viagem finalizada",
  },
} as const

function totalDeViagens(grupo: ViagensMotorista): number {
  return grupo.emAndamento.length + grupo.finalizados.length
}

function textoDeViagens(total: number): string {
  return `${total} ${total === 1 ? "viagem" : "viagens"}`
}

interface SecaoViagensProps {
  variante: VarianteSecao
  pedidos: PedidoCompleto[]
  pedidosDoDia: PedidoCompleto[]
  opcoes: OpcoesNovoPedido
}

function SecaoViagens({
  variante,
  pedidos,
  pedidosDoDia,
  opcoes,
}: SecaoViagensProps) {
  const estilos = ESTILOS_SECAO[variante]
  const Icone = variante === "em_andamento" ? Hourglass : CheckCircle2

  return (
    <section className={cn("flex flex-col rounded-lg border", estilos.border)}>
      <div
        className={cn(
          "flex items-center justify-between gap-2 rounded-t-lg px-3 py-2",
          estilos.header,
        )}
      >
        <div className="flex min-w-0 items-center gap-1.5">
          <Icone
            className={cn("h-3.5 w-3.5 shrink-0", estilos.iconColor)}
            aria-hidden="true"
          />
          <h4 className="truncate text-xs font-semibold">{estilos.titulo}</h4>
        </div>
        <span
          className={cn(
            "shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold",
            estilos.badge,
          )}
        >
          {pedidos.length}
        </span>
      </div>

      <div className="flex flex-col gap-2 p-2">
        {pedidos.length === 0 ? (
          <p className="px-2 py-4 text-center text-xs text-muted-foreground">
            {estilos.vazio}
          </p>
        ) : (
          pedidos.map((pedido) => (
            <PedidoCard
              key={pedido.id}
              pedido={pedido}
              pedidosDoDia={pedidosDoDia}
              opcoes={opcoes}
            />
          ))
        )}
      </div>
    </section>
  )
}

interface MotoristaColunaProps {
  grupo: ViagensMotorista
  pedidosDoDia: PedidoCompleto[]
  opcoes: OpcoesNovoPedido
}

function MotoristaColuna({
  grupo,
  pedidosDoDia,
  opcoes,
}: MotoristaColunaProps) {
  const total = totalDeViagens(grupo)

  return (
    <section className="flex max-h-[70vh] w-72 shrink-0 flex-col gap-3 overflow-y-auto rounded-xl border bg-muted/20 p-3 sm:w-80 md:max-h-[calc(100vh-220px)]">
      <header className="flex items-center gap-2">
        <Avatar className="h-9 w-9 shrink-0">
          <AvatarFallback
            className="text-xs font-semibold text-white"
            style={{ backgroundColor: grupo.motorista.cor }}
          >
            {grupo.motorista.iniciais}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-sm font-semibold">
            {grupo.motorista.nome}
          </h3>
          <p className="text-xs text-muted-foreground">
            Total: {textoDeViagens(total)}
          </p>
        </div>
      </header>

      <SecaoViagens
        variante="em_andamento"
        pedidos={grupo.emAndamento}
        pedidosDoDia={pedidosDoDia}
        opcoes={opcoes}
      />
      <SecaoViagens
        variante="finalizado"
        pedidos={grupo.finalizados}
        pedidosDoDia={pedidosDoDia}
        opcoes={opcoes}
      />
    </section>
  )
}

export function ViagensMotoristas({
  grupos,
  pedidosDoDia,
  opcoes,
}: ViagensMotoristasProps) {
  if (grupos.length === 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-2 rounded-xl border border-dashed p-10 text-center text-muted-foreground">
        <Truck
          className="h-10 w-10 text-muted-foreground/40"
          aria-hidden="true"
        />
        <p className="text-sm font-medium">Nenhum motorista ativo</p>
        <p className="text-xs">
          Cadastre ou ative motoristas para acompanhar as viagens.
        </p>
      </div>
    )
  }

  return (
    <div className="flex flex-1 gap-4 overflow-x-auto pb-2">
      {grupos.map((grupo) => (
        <MotoristaColuna
          key={grupo.motorista.id}
          grupo={grupo}
          pedidosDoDia={pedidosDoDia}
          opcoes={opcoes}
        />
      ))}
    </div>
  )
}
