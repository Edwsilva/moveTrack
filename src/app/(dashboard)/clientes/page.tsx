import { createClient } from "@/lib/supabase-server"
import { ClientesLista } from "./clientes-lista"
import type { Cliente } from "@/lib/types"

async function getClientes(): Promise<{ clientes: Cliente[]; total: number }> {
  const supabase = await createClient()

  const { data, count, error } = await supabase
    .from("clientes")
    .select("*", { count: "exact" })
    .order("nome", { ascending: true })

  if (error) {
    console.error("[clientes] erro ao buscar:", error.message)
    return { clientes: [], total: 0 }
  }

  return { clientes: (data as Cliente[]) ?? [], total: count ?? 0 }
}

export default async function ClientesPage() {
  const { clientes, total } = await getClientes()

  return (
    <div className="max-w-5xl">
      <ClientesLista clientes={clientes} total={total} />
    </div>
  )
}
