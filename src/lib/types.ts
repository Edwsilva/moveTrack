export type StatusPedido = "novo" | "em_andamento" | "finalizado" | "agendado" | "cancelado"

export interface Pedido {
  id: string
  status: StatusPedido
  created_at: string
}

export interface Motorista {
  id: string
  nome: string
  iniciais: string
  cor: string
}

export interface Localizacao {
  id: string
  motorista_id: string
  latitude: number
  longitude: number
  precisao: number | null
  updated_at: string
}

export interface MotoristaComLocalizacao extends Motorista {
  localizacao: Localizacao | null
  ativo: boolean
}

export type TipoEntrega = "ENTREGA" | "COLETA"

export interface ItemEntrega {
  tipo: TipoEntrega
  quantidade: number
  volumeLitros: number
}

export interface PedidoCompleto {
  id: string
  numero: string
  cliente: string
  endereco: string
  complemento?: string
  distanciaKm: number
  volumeLitros: number
  itens: ItemEntrega[]
  motorista?: Motorista
  status: StatusPedido
  dataEntrega: string // ISO date string
  atualizadoEm: string // texto relativo: "há 35 minutos"
  reagendamentos?: number
  observacao?: string
}
