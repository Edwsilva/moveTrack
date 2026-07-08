import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase-server"
import { hashPin, normalizePhone, phoneToAuthEmail } from "@/lib/pin-utils"

export async function POST(request: Request) {
  const body = await request.json()
  const { phone, pin } = body as { phone: string; pin: string }

  if (!phone || !pin) {
    return NextResponse.json(
      { error: "Telefone e PIN são obrigatórios" },
      { status: 400 },
    )
  }

  if (pin.length !== 4) {
    return NextResponse.json(
      { error: "PIN deve ter 4 dígitos" },
      { status: 400 },
    )
  }

  const normalizedPhone = normalizePhone(phone)
  const pinHashed = hashPin(pin)
  const authEmail = phoneToAuthEmail(normalizedPhone)

  const supabase = await createClient()

  const { data: usuario, error } = await supabase
    .from("usuarios")
    .select("id, nome, pin_hash, status")
    .eq("telefone", normalizedPhone)
    .single()

  if (error || !usuario) {
    return NextResponse.json(
      { error: "Usuário não encontrado" },
      { status: 404 },
    )
  }

  if (usuario.status !== "ativo") {
    return NextResponse.json(
      { error: "Usuário inativo" },
      { status: 403 },
    )
  }

  if (!usuario.pin_hash) {
    return NextResponse.json(
      { error: "PIN não configurado. Faça login pelo email." },
      { status: 400 },
    )
  }

  if (usuario.pin_hash !== pinHashed) {
    return NextResponse.json(
      { error: "PIN incorreto" },
      { status: 401 },
    )
  }

  const { data: authData, error: authError } =
    await supabase.auth.signInWithPassword({
      email: authEmail,
      password: pin,
    })

  if (authError) {
    return NextResponse.json(
      { error: "Erro ao autenticar" },
      { status: 500 },
    )
  }

  return NextResponse.json({
    session: authData.session,
    user: {
      id: usuario.id,
      nome: usuario.nome,
    },
  })
}
