import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase-server"
import { createAdminClient } from "@/lib/supabase-admin"
import { normalizePhone } from "@/lib/auth-utils"

interface LoginTelefoneBody {
  telefone?: string
  password?: string
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as LoginTelefoneBody
    const telefone = normalizePhone(body.telefone ?? "")
    const password = body.password ?? ""

    if (!telefone || !password) {
      return NextResponse.json(
        { error: "Telefone e senha são obrigatórios" },
        { status: 400 },
      )
    }

    const admin = createAdminClient()
    const { data: usuario } = await admin
      .from("usuarios")
      .select("id, nome, email, status")
      .eq("telefone", telefone)
      .maybeSingle()

    if (!usuario?.email || usuario.status === "inativo") {
      return NextResponse.json(
        { error: "Telefone ou senha inválidos" },
        { status: 401 },
      )
    }

    const supabase = await createClient()
    const { data, error } = await supabase.auth.signInWithPassword({
      email: usuario.email,
      password,
    })

    if (error || !data.user) {
      return NextResponse.json(
        { error: "Telefone ou senha inválidos" },
        { status: 401 },
      )
    }

    return NextResponse.json({
      user: {
        id: usuario.id,
        nome: usuario.nome,
      },
    })
  } catch (err) {
    console.error("[auth/telefone] unexpected error:", err)
    return NextResponse.json(
      { error: "Erro interno do servidor" },
      { status: 500 },
    )
  }
}
