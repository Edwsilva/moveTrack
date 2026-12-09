import { NextResponse } from "next/server"
import { z } from "zod"
import { createClient } from "@/lib/supabase-server"
import {
  cancelarPedidoSchema,
  STATUS_CANCELAVEIS,
} from "@/app/(dashboard)/pedidos/_domain/pedido.cancelamento"
import { erro, lerCorpo, verificarAdmin } from "../../_lib/respostas"

interface PedidoCancelado {
  id: string
  numero: number
}

interface CancelarParams {
  params: Promise<{ id: string }>
}

export async function POST(request: Request, { params }: CancelarParams) {
  const { id } = await params
  if (!z.uuid().safeParse(id).success) return erro("Pedido inválido", 400)

  const parsed = cancelarPedidoSchema.safeParse(await lerCorpo(request))
  if (!parsed.success) {
    return erro("Dados do cancelamento inválidos", 400, parsed.error.issues[0]?.message)
  }

  const supabase = await createClient()
  const semPermissao = await verificarAdmin(supabase)
  if (semPermissao) return semPermissao

  const { data: pedido, error } = await supabase
    .from("pedidos")
    .update({
      status: "cancelado",
      motivo_cancelamento: parsed.data.motivo,
      cancelado_em: new Date().toISOString(),
    })
    .eq("id", id)
    .in("status", [...STATUS_CANCELAVEIS])
    .select("id, numero")
    .maybeSingle<PedidoCancelado>()

  if (error) return erro("Erro ao cancelar pedido", 500, error.message)

  if (!pedido) {
    return erro(
      "Pedido não pode ser cancelado",
      409,
      "O pedido não existe ou já foi finalizado ou cancelado.",
    )
  }

  return NextResponse.json({ success: true, pedido })
}
