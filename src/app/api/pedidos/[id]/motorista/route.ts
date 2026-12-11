import { NextResponse } from "next/server"
import { z } from "zod"
import {
  associarMotoristaSchema,
  STATUS_ATRIBUIVEIS,
} from "@/app/(dashboard)/pedidos/_domain/pedido.atribuicao"
import { createClient } from "@/lib/supabase-server"
import type { StatusPedido } from "@/lib/types"
import { viagemEmAndamentoDoMotorista } from "../../_lib/motorista"
import { erro, lerCorpo, verificarAdmin } from "../../_lib/respostas"

interface RotaMotoristaContext {
  params: Promise<{ id: string }>
}

interface PedidoAtribuicao {
  id: string
  numero: number
  status: StatusPedido
}

interface PedidoAtribuido {
  id: string
  numero: number
  status: StatusPedido
}

const STATUS_PERMITIDOS: readonly StatusPedido[] = STATUS_ATRIBUIVEIS

export async function POST(request: Request, { params }: RotaMotoristaContext) {
  const { id } = await params
  if (!z.uuid().safeParse(id).success) return erro("Pedido inválido", 400)

  const parsed = associarMotoristaSchema.safeParse(await lerCorpo(request))
  if (!parsed.success) {
    return erro("Dados inválidos", 400, parsed.error.issues[0]?.message)
  }

  const supabase = await createClient()
  const semPermissao = await verificarAdmin(supabase)
  if (semPermissao) return semPermissao

  const { data: pedido, error: buscaError } = await supabase
    .from("pedidos")
    .select("id, numero, status")
    .eq("id", id)
    .maybeSingle<PedidoAtribuicao>()

  if (buscaError) return erro("Erro ao buscar pedido", 500, buscaError.message)
  if (!pedido) return erro("Pedido não encontrado", 404)

  if (!STATUS_PERMITIDOS.includes(pedido.status)) {
    return erro("Este pedido não pode receber motorista", 409, `Status atual: ${pedido.status}`)
  }

  const emAndamento = await viagemEmAndamentoDoMotorista(supabase, parsed.data.motoristaId)
  if (emAndamento) {
    return erro(
      "Este motorista já está em outra viagem em andamento",
      409,
      `Viagem #${emAndamento.numero}`,
    )
  }

  const { data: atualizado, error: updateError } = await supabase
    .from("pedidos")
    .update({
      motorista_id: parsed.data.motoristaId,
      veiculo_id: parsed.data.veiculoId,
      status: "em_andamento",
    })
    .eq("id", id)
    .select("id, numero, status")
    .single<PedidoAtribuido>()

  if (updateError || !atualizado) {
    if (updateError?.code === "P0005") {
      return erro("Este motorista já está em outra viagem em andamento", 409)
    }
    if (updateError?.code === "P0006") {
      return erro("Este veículo já está em outra viagem em andamento", 409)
    }
    return erro("Erro ao associar motorista", 500, updateError?.message)
  }

  return NextResponse.json({ success: true, pedido: atualizado })
}
