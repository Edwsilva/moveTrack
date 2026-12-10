import { NextResponse } from "next/server"
import { z } from "zod"
import { priorizarPedidoSchema } from "@/app/(dashboard)/pedidos/_domain/pedido.schema"
import { createClient } from "@/lib/supabase-server"
import { erro, lerCorpo, verificarAdmin } from "../../_lib/respostas"

interface RouteContext {
  params: Promise<{ id: string }>
}

interface ResultadoPriorizacao {
  pedido_urgente_numero: number
  pedido_reagendado_numero: number
  motorista_id: string
}

const ERROS_DE_REGRA = new Set(["P0001", "P0002"])

export async function POST(request: Request, { params }: RouteContext) {
  const { id } = await params
  if (!z.uuid().safeParse(id).success) return erro("Pedido inválido", 400)

  const parsed = priorizarPedidoSchema.safeParse(await lerCorpo(request))
  if (!parsed.success) {
    return erro("Dados inválidos", 400, parsed.error.issues[0]?.message)
  }

  const supabase = await createClient()
  const semPermissao = await verificarAdmin(supabase)
  if (semPermissao) return semPermissao

  const { data, error } = await supabase
    .rpc("priorizar_pedido_urgente", {
      p_pedido_urgente_id: id,
      p_pedido_em_andamento_id: parsed.data.pedidoEmAndamentoId,
    })
    .single<ResultadoPriorizacao>()

  if (error) {
    const status = error.code && ERROS_DE_REGRA.has(error.code) ? 409 : 500
    return erro("Não foi possível priorizar o pedido", status, error.message)
  }

  return NextResponse.json({
    success: true,
    pedidoUrgenteNumero: data.pedido_urgente_numero,
    pedidoReagendadoNumero: data.pedido_reagendado_numero,
  })
}
