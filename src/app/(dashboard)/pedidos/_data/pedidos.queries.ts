import { createClient } from "@/lib/supabase-server"
import type { PedidoCompleto } from "@/lib/types"
import { mapPedidoRow } from "../_domain/pedido.mappers"
import { STATUS_REAGENDAVEIS } from "../_domain/reagendamento.schema"
import type {
  OpcaoCliente,
  OpcaoMotorista,
  OpcaoVeiculo,
  OpcoesNovoPedido,
  PedidoRow,
} from "../_domain/pedido.types"

const PEDIDO_SELECT = `
  id, numero, status, data_entrega, hora_entrega, endereco, complemento, distancia_km,
  volume_litros, observacao, motivo_cancelamento, reagendamentos, urgente, updated_at,
  cliente:clientes(nome),
  motorista:usuarios(id, nome, iniciais, cor),
  itens:pedido_itens(tipo, quantidade, volume_litros)
`

interface IntervaloPedidos {
  inicio: string
  fim: string
  dataSelecionada: string
}

export async function buscarPedidos({
  inicio,
  fim,
  dataSelecionada,
}: IntervaloPedidos): Promise<PedidoCompleto[]> {
  const supabase = await createClient()

  const { data, error } = await supabase
    .from("pedidos")
    .select(PEDIDO_SELECT)
    .or(
      `and(data_entrega.gte.${inicio},data_entrega.lte.${fim}),data_entrega.eq.${dataSelecionada}`,
    )
    .order("hora_entrega", { ascending: true, nullsFirst: false })
    .order("created_at", { ascending: true })
    .returns<PedidoRow[]>()

  if (error) {
    console.error("[pedidos] erro ao buscar pedidos:", error.message)
    return []
  }

  return (data ?? []).map(mapPedidoRow)
}

const LIMITE_AGENDADOS_FUTUROS = 200

export async function buscarAgendadosFuturos(aposData: string): Promise<PedidoCompleto[]> {
  const supabase = await createClient()

  const { data, error } = await supabase
    .from("pedidos")
    .select(PEDIDO_SELECT)
    .gt("data_entrega", aposData)
    .in("status", [...STATUS_REAGENDAVEIS])
    .order("data_entrega", { ascending: true })
    .order("hora_entrega", { ascending: true, nullsFirst: false })
    .limit(LIMITE_AGENDADOS_FUTUROS)
    .returns<PedidoRow[]>()

  if (error) {
    console.error("[pedidos] erro ao buscar agendamentos futuros:", error.message)
    return []
  }

  return (data ?? []).map(mapPedidoRow)
}

async function buscarClientes(): Promise<OpcaoCliente[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("clientes")
    .select("id, nome, endereco, numero, complemento")
    .eq("ativo", true)
    .order("nome")
    .returns<OpcaoCliente[]>()

  if (error) console.error("[pedidos] erro ao buscar clientes:", error.message)
  return data ?? []
}

async function buscarMotoristas(): Promise<OpcaoMotorista[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("usuarios")
    .select("id, nome, iniciais, cor")
    .contains("perfis", ["motorista"])
    .eq("status", "ativo")
    .order("nome")
    .returns<OpcaoMotorista[]>()

  if (error) console.error("[pedidos] erro ao buscar motoristas:", error.message)
  return data ?? []
}

async function buscarVeiculos(): Promise<OpcaoVeiculo[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("veiculos")
    .select("id, nome, placa")
    .eq("ativo", true)
    .order("nome")
    .returns<OpcaoVeiculo[]>()

  if (error) console.error("[pedidos] erro ao buscar veículos:", error.message)
  return data ?? []
}

export async function buscarOpcoesNovoPedido(): Promise<OpcoesNovoPedido> {
  const [clientes, motoristas, veiculos] = await Promise.all([
    buscarClientes(),
    buscarMotoristas(),
    buscarVeiculos(),
  ])

  return { clientes, motoristas, veiculos }
}
