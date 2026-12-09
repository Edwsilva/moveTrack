import { NextResponse } from "next/server"
import type { createClient } from "@/lib/supabase-server"

type SupabaseServer = Awaited<ReturnType<typeof createClient>>

export function respostaErro(mensagem: string, status: number, details?: string) {
  return NextResponse.json({ error: mensagem, details }, { status })
}

export async function verificarAdmin(supabase: SupabaseServer): Promise<NextResponse | null> {
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return respostaErro("Não autenticado", 401)

  const { data } = await supabase
    .from("usuarios")
    .select("perfis")
    .eq("user_id", user.id)
    .single<{ perfis: string[] | null }>()

  if (!data?.perfis?.includes("admin")) return respostaErro("Sem permissão", 403)

  return null
}

export async function lerCorpoJson(request: Request): Promise<unknown> {
  try {
    return await request.json()
  } catch {
    return null
  }
}
