import type { Motorista, StatusPedido, TipoEntrega } from "@/lib/types"

export interface OpcaoCliente {
  id: string
  nome: string
  endereco: string | null
  numero: string | null
  complemento: string | null
}

export type OpcaoMotorista = Motorista

export interface OpcaoVeiculo {
  id: string
  nome: string
  placa: string
}

export interface OpcoesNovoPedido {
  clientes: OpcaoCliente[]
  motoristas: OpcaoMotorista[]
  veiculos: OpcaoVeiculo[]
}

export interface PedidoItemRow {
  tipo: TipoEntrega
  quantidade: number
  volume_litros: number
}

export interface PedidoRow {
  id: string
  numero: number
  status: StatusPedido
  data_entrega: string | null
  hora_entrega: string | null
  endereco: string
  complemento: string | null
  distancia_km: number | null
  volume_litros: number | null
  observacao: string | null
  motivo_cancelamento: string | null
  reagendamentos: number | null
  urgente: boolean | null
  updated_at: string
  cliente: { nome: string } | null
  motorista: Motorista | null
  itens: PedidoItemRow[]
}
