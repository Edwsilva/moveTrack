import { NextResponse } from "next/server"
import { statusAoCriar } from "@/app/(dashboard)/pedidos/_domain/pedido.atribuicao"
import {
  novoPedidoSchema,
  type NovoPedidoInput,
} from "@/app/(dashboard)/pedidos/_domain/pedido.schema"
import { createClient } from "@/lib/supabase-server"
import { viagemEmAndamentoDoMotorista } from "./_lib/motorista"
import { erro, lerCorpo, verificarAdmin } from "./_lib/respostas"

interface PedidoCriado {
  id: string
  numero: number
}

function montarPedido(input: NovoPedidoInput) {
  return {
    cliente_id: input.clienteId,
    motorista_id: input.motoristaId ?? null,
    veiculo_id: input.veiculoId ?? null,
    status: statusAoCriar(input.motoristaId),
    data_entrega: input.dataEntrega,
    hora_entrega: input.horaEntrega || null,
    endereco: input.endereco,
    complemento: input.complemento || null,
    volume_litros: input.quantidade * input.volumeLitros,
    observacao: input.observacao || null,
    urgente: input.urgente,
  }
}

export async function POST(request: Request) {
  const parsed = novoPedidoSchema.safeParse(await lerCorpo(request))

  if (!parsed.success) {
    return erro("Dados do pedido inválidos", 400, parsed.error.issues[0]?.message)
  }

  const supabase = await createClient()
  const semPermissao = await verificarAdmin(supabase)
  if (semPermissao) return semPermissao

  const input = parsed.data

  if (input.motoristaId) {
    const emAndamento = await viagemEmAndamentoDoMotorista(supabase, input.motoristaId)
    if (emAndamento) {
      return erro(
        "Este motorista já está em outra viagem em andamento",
        409,
        `Viagem #${emAndamento.numero}`,
      )
    }
  }

  const { data: pedido, error: pedidoError } = await supabase
    .from("pedidos")
    .insert(montarPedido(input))
    .select("id, numero")
    .single<PedidoCriado>()

  if (pedidoError || !pedido) {
    if (pedidoError?.code === "P0005") {
      return erro("Este motorista já está em outra viagem em andamento", 409)
    }
    if (pedidoError?.code === "P0006") {
      return erro("Este veículo já está em outra viagem em andamento", 409)
    }
    return erro("Erro ao cadastrar pedido", 500, pedidoError?.message)
  }

  const { error: itemError } = await supabase.from("pedido_itens").insert({
    pedido_id: pedido.id,
    tipo: input.tipo,
    quantidade: input.quantidade,
    volume_litros: input.volumeLitros,
  })

  if (itemError) {
    await supabase.from("pedidos").delete().eq("id", pedido.id)
    return erro("Erro ao cadastrar itens do pedido", 500, itemError.message)
  }

  return NextResponse.json({ success: true, pedido }, { status: 201 })
}
