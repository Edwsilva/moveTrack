import { NextResponse } from "next/server"
import { z } from "zod"
import { createClient } from "@/lib/supabase-server"
import {
  cancelarPedidoSchema,
  STATUS_CANCELAVEIS,
  STATUS_REATRIBUIVEIS,
} from "@/app/(dashboard)/pedidos/_domain/pedido.cancelamento"
import { erro, lerCorpo, verificarAdmin, type SupabaseServer } from "../../_lib/respostas"

interface PedidoCancelado {
  id: string
  numero: number
  motorista_id: string | null
}

interface PedidoReatribuido {
  id: string
  numero: number
}

interface CancelarParams {
  params: Promise<{ id: string }>
}

interface ResultadoReatribuicao {
  viagem: PedidoReatribuido | null
  aviso?: string
}

async function reatribuirViagem(
  supabase: SupabaseServer,
  novaViagemId: string,
  motoristaId: string,
): Promise<ResultadoReatribuicao> {
  const { data, error } = await supabase
    .from("pedidos")
    .update({ motorista_id: motoristaId })
    .eq("id", novaViagemId)
    .in("status", [...STATUS_REATRIBUIVEIS])
    .select("id, numero")
    .maybeSingle<PedidoReatribuido>()

  if (error) return { viagem: null, aviso: `Não foi possível atribuir a nova viagem: ${error.message}` }
  if (!data) return { viagem: null, aviso: "A nova viagem não está mais disponível para atribuição." }

  return { viagem: data }
}

export async function POST(request: Request, { params }: CancelarParams) {
  const { id } = await params
  if (!z.uuid().safeParse(id).success) return erro("Pedido inválido", 400)

  const parsed = cancelarPedidoSchema.safeParse(await lerCorpo(request))
  if (!parsed.success) {
    return erro("Dados do cancelamento inválidos", 400, parsed.error.issues[0]?.message)
  }

  const { motivo, novaViagemId } = parsed.data
  if (novaViagemId === id) return erro("A nova viagem deve ser outro pedido", 400)

  const supabase = await createClient()
  const semPermissao = await verificarAdmin(supabase)
  if (semPermissao) return semPermissao

  const { data: pedido, error } = await supabase
    .from("pedidos")
    .update({
      status: "cancelado",
      motivo_cancelamento: motivo,
      cancelado_em: new Date().toISOString(),
    })
    .eq("id", id)
    .in("status", [...STATUS_CANCELAVEIS])
    .select("id, numero, motorista_id")
    .maybeSingle<PedidoCancelado>()

  if (error) return erro("Erro ao cancelar pedido", 500, error.message)

  if (!pedido) {
    return erro(
      "Pedido não pode ser cancelado",
      409,
      "O pedido não existe ou já foi finalizado ou cancelado.",
    )
  }

  const reatribuicao =
    novaViagemId && pedido.motorista_id
      ? await reatribuirViagem(supabase, novaViagemId, pedido.motorista_id)
      : { viagem: null }

  return NextResponse.json({
    success: true,
    pedido: { id: pedido.id, numero: pedido.numero },
    novaViagem: reatribuicao.viagem,
    aviso: reatribuicao.aviso,
  })
}
