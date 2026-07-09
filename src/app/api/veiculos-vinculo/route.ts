import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase-server"

export async function POST(request: Request) {
  const body = await request.json()
  const { usuario_id, veiculo_id } = body as {
    usuario_id: string
    veiculo_id: string
  }

  if (!usuario_id || !veiculo_id) {
    return NextResponse.json(
      { error: "usuario_id e veiculo_id são obrigatórios" },
      { status: 400 },
    )
  }

  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: "Não autenticado" }, { status: 401 })
  }

  const { data: isAdmin } = await supabase
    .from("usuarios")
    .select("perfis")
    .eq("user_id", user.id)
    .single()

  if (!isAdmin?.perfis?.includes("admin")) {
    return NextResponse.json({ error: "Sem permissão" }, { status: 403 })
  }

  const { data: veiculo } = await supabase
    .from("veiculos")
    .select("id, ativo")
    .eq("id", veiculo_id)
    .single()

  if (!veiculo || !veiculo.ativo) {
    return NextResponse.json(
      { error: "Veículo não encontrado ou inativo" },
      { status: 404 },
    )
  }

  const { data: vinculoExistente } = await supabase
    .from("usuario_veiculo")
    .select("id")
    .eq("usuario_id", usuario_id)
    .is("fim", null)
    .maybeSingle()

  if (vinculoExistente) {
    await supabase
      .from("usuario_veiculo")
      .update({ fim: new Date().toISOString() })
      .eq("id", vinculoExistente.id)
  }

  const { error } = await supabase.from("usuario_veiculo").insert({
    usuario_id,
    veiculo_id,
    inicio: new Date().toISOString(),
  })

  if (error) {
    return NextResponse.json(
      { error: "Erro ao vincular veículo", details: error.message },
      { status: 500 },
    )
  }

  return NextResponse.json({ success: true })
}

export async function DELETE(request: Request) {
  const { searchParams } = new URL(request.url)
  const usuario_id = searchParams.get("usuario_id")

  if (!usuario_id) {
    return NextResponse.json(
      { error: "usuario_id é obrigatório" },
      { status: 400 },
    )
  }

  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: "Não autenticado" }, { status: 401 })
  }

  const { data: isAdmin } = await supabase
    .from("usuarios")
    .select("perfis")
    .eq("user_id", user.id)
    .single()

  if (!isAdmin?.perfis?.includes("admin")) {
    return NextResponse.json({ error: "Sem permissão" }, { status: 403 })
  }

  const { error } = await supabase
    .from("usuario_veiculo")
    .update({ fim: new Date().toISOString() })
    .eq("usuario_id", usuario_id)
    .is("fim", null)

  if (error) {
    return NextResponse.json(
      { error: "Erro ao desvincular veículo", details: error.message },
      { status: 500 },
    )
  }

  return NextResponse.json({ success: true })
}
