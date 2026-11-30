import { NextRequest, NextResponse } from "next/server"
import { createServerClient } from "@supabase/ssr"
import { createClient as createAdminClient } from "@supabase/supabase-js"
import { hashPin, normalizePhone, phoneToAuthEmail } from "@/lib/pin-utils"

export async function POST(request: NextRequest) {
  try {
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

    // Cliente admin (service role) — apenas para leitura de dados privados
    const adminClient = createAdminClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
    )

    const { data: usuario, error } = await adminClient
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

    // Cliente com ANON_KEY para signInWithPassword — propaga cookies de sessão
    const cookiesToSet: { name: string; value: string; options: object }[] = []

    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return request.cookies.getAll()
          },
          setAll(toSet) {
            toSet.forEach(({ name, value, options }) => {
              cookiesToSet.push({ name, value, options })
            })
          },
        },
      },
    )

    const { data: authData, error: authError } =
      await supabase.auth.signInWithPassword({
        email: authEmail,
        password: pinHashed,
      })

    if (authError) {
      console.error("[pin/route] signInWithPassword error:", authError)
      return NextResponse.json(
        { error: "Erro ao autenticar" },
        { status: 500 },
      )
    }

    const successResponse = NextResponse.json({
      session: authData.session,
      user: {
        id: usuario.id,
        nome: usuario.nome,
      },
    })

    cookiesToSet.forEach(({ name, value, options }) => {
      successResponse.cookies.set(
        name,
        value,
        options as Parameters<typeof successResponse.cookies.set>[2],
      )
    })

    return successResponse
  } catch (err) {
    console.error("[pin/route] unexpected error:", err)
    return NextResponse.json(
      { error: "Erro interno do servidor" },
      { status: 500 },
    )
  }
}
