import type { Motorista, PedidoCompleto } from "@/lib/types"

export interface ViagensMotorista {
  motorista: Motorista
  emAndamento: PedidoCompleto[]
  finalizados: PedidoCompleto[]
}

export function agruparViagensPorMotorista(
  motoristas: Motorista[],
  pedidos: PedidoCompleto[],
): ViagensMotorista[] {
  const grupos = new Map<string, ViagensMotorista>()

  for (const motorista of motoristas) {
    grupos.set(motorista.id, {
      motorista,
      emAndamento: [],
      finalizados: [],
    })
  }

  for (const pedido of pedidos) {
    if (!pedido.motorista) continue
    if (pedido.status !== "em_andamento" && pedido.status !== "finalizado") {
      continue
    }

    let grupo = grupos.get(pedido.motorista.id)
    if (!grupo) {
      grupo = {
        motorista: pedido.motorista,
        emAndamento: [],
        finalizados: [],
      }
      grupos.set(pedido.motorista.id, grupo)
    }

    if (pedido.status === "em_andamento") {
      grupo.emAndamento.push(pedido)
    } else {
      grupo.finalizados.push(pedido)
    }
  }

  return Array.from(grupos.values())
}
