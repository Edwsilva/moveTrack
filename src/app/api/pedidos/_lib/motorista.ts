import type { SupabaseServer } from "./respostas"

export interface ViagemEmAndamento {
  id: string
  numero: number
}

export async function viagemEmAndamentoDoMotorista(
  supabase: SupabaseServer,
  motoristaId: string,
): Promise<ViagemEmAndamento | null> {
  const { data } = await supabase
    .from("pedidos")
    .select("id, numero")
    .eq("motorista_id", motoristaId)
    .eq("status", "em_andamento")
    .maybeSingle<ViagemEmAndamento>()

  return data ?? null
}
