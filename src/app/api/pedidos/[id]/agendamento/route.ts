import { NextResponse } from "next/server"
import { z } from "zod"
import { createClient } from "@/lib/supabase-server"
import type { StatusPedido } from "@/lib/types"
import {
  reagendamentoSchema,
  STATUS_REAGENDAVEIS,
} from "@/app/(dashboard)/pedidos/_domain/reagendamento.schema"
import { lerCorpoJson, respostaErro, verificarAdmin } from "../../_lib/verificar-admin"

interface RotaAgendamentoContext {
  params: Promise<{ id: string }>
}

interface PedidoAgendamento {
  id: string
  numero: number
  status: StatusPedido
  data_entrega: string | null
  hora_entrega: string | null
  reagendamentos: number | null
}

const STATUS_PERMITIDOS: readonly StatusPedido[] = STATUS_REAGENDAVEIS

function normalizarHora(hora: string | null | undefined): string | null {
  if (!hora) return null
  return hora.slice(0, 5)
}

function mesmoAgendamento(
  pedido: PedidoAgendamento,
  dataEntrega: string,
  horaEntrega: string | null,
): boolean {
  return (
    pedido.data_entrega === dataEntrega &&
    normalizarHora(pedido.hora_entrega) === normalizarHora(horaEntrega)
  )
}

export async function PATCH(request: Request, { params }: RotaAgendamentoContext) {
  const { id } = await params
  if (!z.uuid().safeParse(id).success) return respostaErro("Pedido inválido", 400)

  const parsed = reagendamentoSchema.safeParse(await lerCorpoJson(request))
  if (!parsed.success) {
    return respostaErro("Dados de agendamento inválidos", 400, parsed.error.issues[0]?.message)
  }

  const supabase = await createClient()
  const semPermissao = await verificarAdmin(supabase)
  if (semPermissao) return semPermissao

  const { data: pedido, error: buscaError } = await supabase
    .from("pedidos")
    .select("id, numero, status, data_entrega, hora_entrega, reagendamentos")
    .eq("id", id)
    .maybeSingle<PedidoAgendamento>()

  if (buscaError) return respostaErro("Erro ao buscar pedido", 500, buscaError.message)
  if (!pedido) return respostaErro("Pedido não encontrado", 404)

  if (!STATUS_PERMITIDOS.includes(pedido.status)) {
    return respostaErro("Este pedido não pode ser reagendado", 409, `Status atual: ${pedido.status}`)
  }

  const dataEntrega = parsed.data.dataEntrega
  const horaEntrega = parsed.data.horaEntrega || null

  if (mesmoAgendamento(pedido, dataEntrega, horaEntrega)) {
    return respostaErro("Escolha uma data ou hora diferente da atual", 400)
  }

  const { data: atualizado, error: updateError } = await supabase
    .from("pedidos")
    .update({
      data_entrega: dataEntrega,
      hora_entrega: horaEntrega,
      status: "agendado",
      reagendamentos: (pedido.reagendamentos ?? 0) + 1,
    })
    .eq("id", id)
    .select("id, numero, data_entrega")
    .single<{ id: string; numero: number; data_entrega: string }>()

  if (updateError || !atualizado) {
    return respostaErro("Erro ao reagendar pedido", 500, updateError?.message)
  }

  return NextResponse.json({ success: true, pedido: atualizado })
}
