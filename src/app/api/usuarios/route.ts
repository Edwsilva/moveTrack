import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase-server"
import { createAdminClient } from "@/lib/supabase-admin"
import { hashPin, phoneToAuthEmail } from "@/lib/pin-utils"

export async function POST(request: Request) {
  const body = await request.json()
  const { nome, apelido, email, telefone, status, perfis, iniciais, cor, pin } =
    body as {
      nome: string
      apelido?: string
      email?: string
      telefone: string
      status: string
      perfis: string[]
      iniciais: string
      cor: string
      pin: string
    }

  if (!nome || !telefone || !pin) {
    return NextResponse.json(
      { error: "Nome, telefone e PIN são obrigatórios" },
      { status: 400 },
    )
  }

  const supabase = await createClient()
  const admin = createAdminClient()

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

  const normalizedPhone = telefone.replace(/\D/g, "")
  const authEmail = phoneToAuthEmail(normalizedPhone)
  const pinHashed = hashPin(pin)

  const { data: authUser, error: authError } = await admin.auth.admin.createUser({
    email: authEmail,
    password: pinHashed,
    email_confirm: true,
  })

  if (authError) {
    return NextResponse.json(
      { error: "Erro ao criar conta de acesso", details: authError.message },
      { status: 500 },
    )
  }

  const { error: dbError } = await supabase.from("usuarios").insert({
    user_id: authUser.user.id,
    nome,
    apelido: apelido || null,
    email: email || null,
    telefone: normalizedPhone,
    status,
    perfis,
    iniciais,
    cor,
    pin_hash: pinHashed,
  })

  if (dbError) {
    return NextResponse.json(
      { error: "Erro ao cadastrar usuário", details: dbError.message },
      { status: 500 },
    )
  }

  return NextResponse.json({ success: true })
}
