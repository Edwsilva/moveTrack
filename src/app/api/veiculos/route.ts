import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase-server"

export async function POST(request: Request) {
  const body = await request.json()
  const { nome, placa, modelo } = body as {
    nome: string
    placa: string
    modelo?: string
  }

  if (!nome || !placa) {
    return NextResponse.json(
      { error: "Nome e placa são obrigatórios" },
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

  const normalizedPlaca = placa.toUpperCase().replace(/[^A-Z0-9]/g, "")

  const { data: existing } = await supabase
    .from("veiculos")
    .select("id")
    .eq("placa", normalizedPlaca)
    .maybeSingle()

  if (existing) {
    return NextResponse.json(
      { error: "Já existe um veículo com esta placa" },
      { status: 409 },
    )
  }

  const { error } = await supabase.from("veiculos").insert({
    nome,
    placa: normalizedPlaca,
    modelo: modelo || null,
    ativo: true,
  })

  if (error) {
    return NextResponse.json(
      { error: "Erro ao cadastrar veículo", details: error.message },
      { status: 500 },
    )
  }

  return NextResponse.json({ success: true })
}

export async function DELETE(request: Request) {
  const { searchParams } = new URL(request.url)
  const id = searchParams.get("id")

  if (!id) {
    return NextResponse.json(
      { error: "id é obrigatório" },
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
    .from("veiculos")
    .update({ ativo: false })
    .eq("id", id)

  if (error) {
    return NextResponse.json(
      { error: "Erro ao desativar veículo", details: error.message },
      { status: 500 },
    )
  }

  return NextResponse.json({ success: true })
}
