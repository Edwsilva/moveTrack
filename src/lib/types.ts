export type StatusPedido = "novo" | "em_andamento" | "finalizado" | "agendado" | "cancelado"

export type PerfilUsuario = "motorista" | "financas" | "admin" | "user"
export type StatusUsuario = "ativo" | "inativo" | "convidado"

export interface Usuario {
  id: string
  user_id: string | null
  nome: string
  apelido: string | null
  iniciais: string
  cor: string
  avatar_url: string | null
  email: string | null
  telefone: string | null
  perfis: PerfilUsuario[]
  status: StatusUsuario
  created_at: string
  updated_at: string
}

export interface Veiculo {
  id: string
  placa: string
  nome: string
  modelo: string | null
  ativo: boolean
  created_at: string
}

export interface Pedido {
  id: string
  status: StatusPedido
  created_at: string
}

/** @deprecated Use Usuario */
export interface Motorista {
  id: string
  nome: string
  iniciais: string
  cor: string
}

export type TipoCliente = "PF" | "PJ"

export interface Cliente {
  id: string
  nome: string
  tipo_cliente: TipoCliente
  cpf: string | null
  cnpj: string | null
  telefone: string | null
  whatsapp: string | null
  email: string | null
  email_financeiro: string | null
  cep: string | null
  endereco: string | null
  numero: string | null
  complemento: string | null
  observacoes: string | null
  observacoes_endereco: string | null
  latitude: number | null
  longitude: number | null
  ativo: boolean
  created_at: string
  updated_at: string
}

export interface Localizacao {
  id: string
  usuario_id: string
  latitude: number
  longitude: number
  precisao: number | null
  updated_at: string
}

export interface UsuarioComLocalizacao extends Usuario {
  localizacao: Localizacao | null
}

/** @deprecated Use UsuarioComLocalizacao */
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

export interface Base {
  id: string
  nome: string
  latitude: number
  longitude: number
  raio_metros: number
  ativa: boolean
}

export interface PedidoCompleto {
  id: string
  numero: string
  cliente: string
  endereco: string
  complemento?: string
  distanciaKm?: number
  volumeLitros: number
  itens: ItemEntrega[]
  motorista?: Motorista
  status: StatusPedido
  dataEntrega: string // ISO date string
  horaEntrega?: string // HH:mm
  atualizadoEm: string // texto relativo: "há 35 minutos"
  reagendamentos?: number
  observacao?: string
  motivoCancelamento?: string
  urgente: boolean
}
