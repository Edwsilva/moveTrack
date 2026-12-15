import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase-server"
import { createAdminClient } from "@/lib/supabase-admin"
import { gerarSenhaTemporaria, normalizePhone } from "@/lib/auth-utils"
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

type SupabaseServer = Awaited<ReturnType<typeof createClient>>
type SupabaseAdmin = ReturnType<typeof createAdminClient>

async function verifyAdmin(supabase: SupabaseServer) {
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return { user: null, error: NextResponse.json({ error: "Não autenticado" }, { status: 401 }) }
  }

  const { data } = await supabase
    .from("usuarios")
    .select("perfis")
    .eq("user_id", user.id)
    .single()

  if (!data?.perfis?.includes("admin")) {
    return { user, error: NextResponse.json({ error: "Sem permissão" }, { status: 403 }) }
  }

  return { user, error: null }
}

function validarDadosUsuario(dados: {
  nome?: string
  email?: string
  status?: StatusUsuario
  perfis?: PerfilUsuario[]
}): string | null {
  if (!dados.nome || !dados.email || !EMAIL_REGEX.test(dados.email)) {
    return "Preencha os dados obrigatórios do usuário"
  }
  if (!dados.status || !STATUS_PERMITIDOS.includes(dados.status)) {
    return "Status inválido"
  }
  if (!dados.perfis?.length || dados.perfis.length !== 1 || !PERFIS_PERMITIDOS.includes(dados.perfis[0])) {
    return "Informe exatamente um perfil válido"
  }
  return null
}

async function verificarTelefoneDuplicado(
  supabase: SupabaseServer,
  telefone: string,
  excluindoId?: string,
): Promise<NextResponse | null> {
  if (!telefone) return null

  let query = supabase.from("usuarios").select("id").eq("telefone", telefone)
  if (excluindoId) query = query.neq("id", excluindoId)

  const { data } = await query.maybeSingle()

  if (data) {
    return NextResponse.json(
      { error: "Já existe um usuário com este telefone" },
      { status: 409 },
    )
  }

  return null
}

async function atualizarEmailAuth(
  admin: SupabaseAdmin,
  userId: string,
  email: string,
): Promise<NextResponse | null> {
  const { error } = await admin.auth.admin.updateUserById(userId, { email })

  if (!error) return null

  const jaExiste = error.message.toLowerCase().includes("already")

  return NextResponse.json(
    {
      error: jaExiste
        ? "Já existe uma conta de acesso com este e-mail"
        : "Erro ao atualizar conta de acesso",
      details: error.message,
    },
    { status: jaExiste ? 409 : 500 },
  )
}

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

  const erroValidacao = validarDadosUsuario({ nome, email, status, perfis })

  if (erroValidacao || !iniciais || !cor) {
    return NextResponse.json(
      { error: erroValidacao ?? "Preencha os dados obrigatórios do usuário" },
      { status: 400 },
    )
  }

  const normalizedPhone = telefone ? normalizePhone(telefone) : ""

  if (metodoLogin === "telefone" && normalizedPhone.length < 10) {
    return NextResponse.json(
      { error: "Telefone é obrigatório para login por telefone" },
      { status: 400 },
    )
  }

  const supabase = await createClient()
  const admin = createAdminClient()

  const auth = await verifyAdmin(supabase)
  if (auth.error) return auth.error

  const telefoneEmUso = await verificarTelefoneDuplicado(supabase, normalizedPhone)
  if (telefoneEmUso) return telefoneEmUso

  const senhaInicial = gerarSenhaTemporaria()

  const { data: authUser, error: authError } =
    await admin.auth.admin.createUser({
      email,
      password: senhaInicial,
      email_confirm: true,
    })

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
    senha_temporaria: true,
  })

  if (dbError) {
    await admin.auth.admin.deleteUser(authUser.user.id)

    return NextResponse.json(
      { error: "Erro ao cadastrar usuário", details: dbError.message },
      { status: 500 },
    )
  }

  return NextResponse.json({ success: true, senhaInicial })
}

interface AtualizarUsuarioBody {
  id?: string
  nome?: string
  apelido?: string | null
  email?: string
  telefone?: string | null
  status?: StatusUsuario
  perfis?: PerfilUsuario[]
  iniciais?: string
}

export async function PUT(request: Request) {
  const body = (await request.json()) as AtualizarUsuarioBody
  const { id, nome, apelido, email, telefone, status, perfis, iniciais } = body

  const erroValidacao = validarDadosUsuario({ nome, email, status, perfis })

  if (!id || !email || erroValidacao || !iniciais) {
    return NextResponse.json(
      { error: erroValidacao ?? "Preencha os dados obrigatórios do usuário" },
      { status: 400 },
    )
  }

  const supabase = await createClient()
  const auth = await verifyAdmin(supabase)
  if (auth.error) return auth.error

  const { data: atual } = await supabase
    .from("usuarios")
    .select("user_id, email, telefone")
    .eq("id", id)
    .maybeSingle()

  if (!atual) {
    return NextResponse.json({ error: "Usuário não encontrado" }, { status: 404 })
  }

  const normalizedPhone = telefone ? normalizePhone(telefone) : ""
  const telefoneEmUso = await verificarTelefoneDuplicado(supabase, normalizedPhone, id)
  if (telefoneEmUso) return telefoneEmUso

  // RLS só permite atualizar a própria linha: mudanças de outros usuários usam o service role
  const admin = createAdminClient()
  const emailMudou = atual.email !== email

  if (emailMudou && atual.user_id) {
    const erroEmail = await atualizarEmailAuth(admin, atual.user_id, email)
    if (erroEmail) return erroEmail
  }

  const { error: dbError } = await admin
    .from("usuarios")
    .update({
      nome,
      apelido: apelido || null,
      email,
      telefone: normalizedPhone || null,
      status,
      perfis,
      iniciais,
    })
    .eq("id", id)

  if (dbError) {
    if (emailMudou && atual.user_id && atual.email) {
      await atualizarEmailAuth(admin, atual.user_id, atual.email)
    }

    return NextResponse.json(
      { error: "Erro ao atualizar usuário", details: dbError.message },
      { status: 500 },
    )
  }

  return NextResponse.json({ success: true })
}

export async function PATCH(request: Request) {
  const body = (await request.json()) as { id?: string; status?: StatusUsuario }
  const { id, status } = body

  if (!id || !status || !STATUS_PERMITIDOS.includes(status)) {
    return NextResponse.json({ error: "Status inválido" }, { status: 400 })
  }

  const supabase = await createClient()
  const auth = await verifyAdmin(supabase)
  if (auth.error) return auth.error

  const { data: alvo } = await supabase
    .from("usuarios")
    .select("user_id")
    .eq("id", id)
    .maybeSingle()

  if (!alvo) {
    return NextResponse.json({ error: "Usuário não encontrado" }, { status: 404 })
  }

  if (auth.user && alvo.user_id === auth.user.id) {
    return NextResponse.json(
      { error: "Você não pode alterar o próprio status" },
      { status: 400 },
    )
  }

  const admin = createAdminClient()
  const { error } = await admin.from("usuarios").update({ status }).eq("id", id)

  if (error) {
    return NextResponse.json(
      { error: "Erro ao alterar status do usuário", details: error.message },
      { status: 500 },
    )
  }

  return NextResponse.json({ success: true })
}

export async function DELETE(request: Request) {
  const { searchParams } = new URL(request.url)
  const id = searchParams.get("id")

  if (!id) {
    return NextResponse.json({ error: "id é obrigatório" }, { status: 400 })
  }

  const supabase = await createClient()
  const auth = await verifyAdmin(supabase)
  if (auth.error) return auth.error

  const { data: alvo } = await supabase
    .from("usuarios")
    .select("user_id")
    .eq("id", id)
    .maybeSingle()

  if (!alvo) {
    return NextResponse.json({ error: "Usuário não encontrado" }, { status: 404 })
  }

  if (auth.user && alvo.user_id === auth.user.id) {
    return NextResponse.json(
      { error: "Não é possível excluir seu próprio usuário" },
      { status: 400 },
    )
  }

  const admin = createAdminClient()

  // A linha precisa sair antes da conta auth (FK usuarios.user_id -> auth.users)
  const { error } = await admin.from("usuarios").delete().eq("id", id)

  if (error) {
    const vinculado = error.message.includes("violates foreign key constraint")

    return NextResponse.json(
      {
        error: vinculado
          ? "Não é possível excluir: o usuário está vinculado a pedidos ou outros registros. Use a opção desativar."
          : "Erro ao excluir usuário",
        details: error.message,
      },
      { status: vinculado ? 409 : 500 },
    )
  }

  if (alvo.user_id) {
    const { error: authError } = await admin.auth.admin.deleteUser(alvo.user_id)

    if (authError) {
      return NextResponse.json(
        {
          error: "Usuário excluído, mas não foi possível remover a conta de acesso",
          details: authError.message,
        },
        { status: 500 },
      )
    }
  }

  return NextResponse.json({ success: true })
}
