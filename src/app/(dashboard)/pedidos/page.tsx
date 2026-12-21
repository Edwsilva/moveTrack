import {
  buscarAgendadosFuturos,
  buscarMotoristasAtivos,
  buscarOpcoesNovoPedido,
  buscarPedidos,
} from "./_data/pedidos.queries"
import { PedidosBoard } from "./_components/pedidos-board"
import { hojeISO, intervaloNavegacao, isDataValida, montarDiasNavegacao } from "./_domain/datas"
import { contarPorData } from "./_domain/pedido.filters"

interface PedidosPageProps {
  searchParams: Promise<{ data?: string }>
}

export default async function PedidosPage({ searchParams }: PedidosPageProps) {
  const { data } = await searchParams
  const hoje = hojeISO()
  const dataSelecionada = isDataValida(data) ? data : hoje
  const { inicio, fim } = intervaloNavegacao(dataSelecionada)

  const [pedidos, agendadosFuturos, opcoes, motoristas] = await Promise.all([
    buscarPedidos({ inicio, fim, dataSelecionada }),
    buscarAgendadosFuturos(fim),
    buscarOpcoesNovoPedido(),
    buscarMotoristasAtivos(),
  ])

  const dias = montarDiasNavegacao(dataSelecionada, contarPorData(pedidos))
  const pedidosDoDia = pedidos.filter((pedido) => pedido.dataEntrega === dataSelecionada)

  return (
    <PedidosBoard
      pedidosDoDia={pedidosDoDia}
      dias={dias}
      dataSelecionada={dataSelecionada}
      hoje={hoje}
      agendadosFuturos={agendadosFuturos}
      opcoes={opcoes}
      motoristas={motoristas}
    />
  )
}
