import { createClient } from "@/lib/supabase-server"
import { UsuariosLista } from "./usuarios-lista"
import type { Usuario } from "@/lib/types"

async function getUsuarios(): Promise<{ usuarios: Usuario[]; total: number }> {
  const supabase = await createClient()

  const { data, count, error } = await supabase
    .from("usuarios")
    .select("*", { count: "exact" })
    .order("nome", { ascending: true })

  if (error) {
    console.error("[usuarios] erro ao buscar:", error.message)
    return { usuarios: [], total: 0 }
  }

  return { usuarios: (data as Usuario[]) ?? [], total: count ?? 0 }
}

export default async function UsuariosPage() {
  const { usuarios, total } = await getUsuarios()

  return (
    <div className="max-w-5xl">
      <UsuariosLista usuarios={usuarios} total={total} />
    </div>
  )
}
