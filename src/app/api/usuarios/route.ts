import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase-server"
import { createAdminClient } from "@/lib/supabase-admin"
import { normalizePhone } from "@/lib/auth-utils"
import type { PerfilUsuario, StatusUsuario } from "@/lib/types"

type MetodoLogin = "email" | "telefone"

interface CriarUsuarioBody {
  nome?: string
  apelido?: string | null
  email?: string
  telefone?: string | null
  metodoLogin?: MetodoLogin
  status?: StatusUsuario
  perfis?: PerfilUsuario[]
  iniciais?: string
  cor?: string
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const STATUS_PERMITIDOS: StatusUsuario[] = ["ativo", "inativo"]
const PERFIS_PERMITIDOS: PerfilUsuario[] = ["motorista", "financas", "admin", "user"]

export async function POST(request: Request) {
  const body = (await request.json()) as CriarUsuarioBody
  const {
    nome,
    apelido,
    email,
    telefone,
    metodoLogin,
    status,
    perfis,
    iniciais,
    cor,
  } = body

  if (metodoLogin !== "email" && metodoLogin !== "telefone") {
    return NextResponse.json(
      { error: "Escolha a forma de login do usuário" },
      { status: 400 },
    )
  }

  if (
    !nome ||
    !email ||
    !EMAIL_REGEX.test(email) ||
    !status ||
    !perfis?.length ||
    !iniciais ||
    !cor
  ) {
    return NextResponse.json(
      { error: "Preencha os dados obrigatórios do usuário" },
      { status: 400 },
    )
  }

  const normalizedPhone = telefone ? normalizePhone(telefone) : ""

  if (!STATUS_PERMITIDOS.includes(status)) {
    return NextResponse.json({ error: "Status inválido" }, { status: 400 })
  }

  if (perfis.length !== 1 || !PERFIS_PERMITIDOS.includes(perfis[0])) {
    return NextResponse.json(
      { error: "Informe exatamente um perfil válido" },
      { status: 400 },
    )
  }

  if (metodoLogin === "telefone" && normalizedPhone.length < 10) {
    return NextResponse.json(
      { error: "Telefone é obrigatório para login por telefone" },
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

  if (normalizedPhone) {
    const { data: telefoneEmUso } = await supabase
      .from("usuarios")
      .select("id")
      .eq("telefone", normalizedPhone)
      .maybeSingle()

    if (telefoneEmUso) {
      return NextResponse.json(
        { error: "Já existe um usuário com este telefone" },
        { status: 409 },
      )
    }
  }

  const origin = process.env.NEXT_PUBLIC_SITE_URL ?? new URL(request.url).origin
  const redirectTo = `${origin}/auth/callback?next=${encodeURIComponent("/auth/update-password")}`

  const { data: authUser, error: authError } =
    await admin.auth.admin.inviteUserByEmail(email, { redirectTo })

  if (authError || !authUser.user) {
    const jaExiste = authError?.message.toLowerCase().includes("already")

    return NextResponse.json(
      {
        error: jaExiste
          ? "Já existe uma conta de acesso com este e-mail"
          : "Erro ao criar conta de acesso",
        details: authError?.message,
      },
      { status: jaExiste ? 409 : 500 },
    )
  }

  const { error: dbError } = await supabase.from("usuarios").insert({
    user_id: authUser.user.id,
    nome,
    apelido: apelido || null,
    email,
    telefone: normalizedPhone || null,
    status,
    perfis,
    iniciais,
    cor,
  })

  if (dbError) {
    await admin.auth.admin.deleteUser(authUser.user.id)

    return NextResponse.json(
      { error: "Erro ao cadastrar usuário", details: dbError.message },
      { status: 500 },
    )
  }

  return NextResponse.json({ success: true })
}
