import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase-server"
import { createAdminClient } from "@/lib/supabase-admin"

interface TrocarSenhaBody {
  password?: string
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as TrocarSenhaBody
    const password = body.password ?? ""

    if (password.length < 6) {
      return NextResponse.json(
        { error: "A senha deve ter no mínimo 6 caracteres" },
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

    const { error } = await supabase.auth.updateUser({ password })

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }

    const admin = createAdminClient()
    const { error: dbError } = await admin
      .from("usuarios")
      .update({ senha_temporaria: false })
      .eq("user_id", user.id)

    if (dbError) {
      return NextResponse.json(
        {
          error:
            "Senha atualizada, mas não foi possível liberar o acesso. Tente novamente.",
        },
        { status: 500 },
      )
    }

    return NextResponse.json({ success: true })
  } catch (err) {
    console.error("[auth/trocar-senha] unexpected error:", err)
    return NextResponse.json(
      { error: "Erro interno do servidor" },
      { status: 500 },
    )
  }
}
