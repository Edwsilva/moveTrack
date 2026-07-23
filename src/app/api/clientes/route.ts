import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase-server"
import { isValidCPF, isValidCNPJ } from "@/lib/cpf-cnpj"

interface ClienteBody {
  id?: string
  nome: string
  tipo_cliente?: "PF" | "PJ"
  cpf?: string
  cnpj?: string
  telefone?: string
  whatsapp?: string
  email?: string
  email_financeiro?: string
  cep?: string
  endereco?: string
  numero?: string
  complemento?: string
  observacoes?: string
  observacoes_endereco?: string
  latitude?: number | null
  longitude?: number | null
  ativo?: boolean
}

function clean(value: string | undefined): string | null {
  return value?.trim() || null
}

async function verifyAdmin(supabase: Awaited<ReturnType<typeof createClient>>) {
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return { error: NextResponse.json({ error: "Não autenticado" }, { status: 401 }) }
  }

  const { data } = await supabase
    .from("usuarios")
    .select("perfis")
    .eq("user_id", user.id)
    .single()

  if (!data?.perfis?.includes("admin")) {
    return { error: NextResponse.json({ error: "Sem permissão" }, { status: 403 }) }
  }

  return { error: null }
}

export async function POST(request: Request) {
  const body = await request.json()
  const { nome, tipo_cliente, cpf, cnpj, telefone, whatsapp, email, email_financeiro,
    cep, endereco, numero, complemento, observacoes, observacoes_endereco,
    latitude, longitude } = body as ClienteBody

  if (!nome) {
    return NextResponse.json({ error: "Nome é obrigatório" }, { status: 400 })
  }

  if (tipo_cliente === "PF" && cpf) {
    const cleaned = cpf.replace(/\D/g, "")
    if (cleaned.length !== 11) {
      return NextResponse.json({ error: "CPF deve ter 11 dígitos" }, { status: 400 })
    }
    if (!isValidCPF(cpf)) {
      return NextResponse.json({ error: "CPF inválido" }, { status: 400 })
    }
  }

  if (tipo_cliente === "PJ" && cnpj) {
    const cleaned = cnpj.replace(/\D/g, "")
    if (cleaned.length !== 14) {
      return NextResponse.json({ error: "CNPJ deve ter 14 dígitos" }, { status: 400 })
    }
    if (!isValidCNPJ(cnpj)) {
      return NextResponse.json({ error: "CNPJ inválido" }, { status: 400 })
    }
  }

  const supabase = await createClient()
  const auth = await verifyAdmin(supabase)
  if (auth.error) return auth.error

  const { error } = await supabase.from("clientes").insert({
    nome,
    tipo_cliente: tipo_cliente || "PF",
    cpf: clean(cpf),
    cnpj: clean(cnpj),
    telefone: clean(telefone),
    whatsapp: clean(whatsapp),
    email: clean(email),
    email_financeiro: clean(email_financeiro),
    cep: clean(cep),
    endereco: clean(endereco),
    numero: clean(numero),
    complemento: clean(complemento),
    observacoes: clean(observacoes),
    observacoes_endereco: clean(observacoes_endereco),
    latitude: latitude ?? null,
    longitude: longitude ?? null,
    ativo: true,
  })

  if (error) {
    return NextResponse.json(
      { error: "Erro ao cadastrar cliente", details: error.message },
      { status: 500 },
    )
  }

  return NextResponse.json({ success: true })
}

export async function PUT(request: Request) {
  const body = await request.json()
  const { id, nome, tipo_cliente, cpf, cnpj, telefone, whatsapp, email, email_financeiro,
    cep, endereco, numero, complemento, observacoes, observacoes_endereco,
    latitude, longitude, ativo } = body as ClienteBody

  if (!id || !nome) {
    return NextResponse.json({ error: "ID e nome são obrigatórios" }, { status: 400 })
  }

  if (tipo_cliente === "PF" && cpf) {
    const cleaned = cpf.replace(/\D/g, "")
    if (cleaned.length !== 11) {
      return NextResponse.json({ error: "CPF deve ter 11 dígitos" }, { status: 400 })
    }
    if (!isValidCPF(cpf)) {
      return NextResponse.json({ error: "CPF inválido" }, { status: 400 })
    }
  }

  if (tipo_cliente === "PJ" && cnpj) {
    const cleaned = cnpj.replace(/\D/g, "")
    if (cleaned.length !== 14) {
      return NextResponse.json({ error: "CNPJ deve ter 14 dígitos" }, { status: 400 })
    }
    if (!isValidCNPJ(cnpj)) {
      return NextResponse.json({ error: "CNPJ inválido" }, { status: 400 })
    }
  }

  const supabase = await createClient()
  const auth = await verifyAdmin(supabase)
  if (auth.error) return auth.error

  const { error } = await supabase
    .from("clientes")
    .update({
      nome,
      tipo_cliente: tipo_cliente || "PF",
      cpf: clean(cpf),
      cnpj: clean(cnpj),
      telefone: clean(telefone),
      whatsapp: clean(whatsapp),
      email: clean(email),
      email_financeiro: clean(email_financeiro),
      cep: clean(cep),
      endereco: clean(endereco),
      numero: clean(numero),
      complemento: clean(complemento),
      observacoes: clean(observacoes),
      observacoes_endereco: clean(observacoes_endereco),
      latitude: latitude ?? null,
      longitude: longitude ?? null,
      ativo: ativo ?? true,
    })
    .eq("id", id)

  if (error) {
    return NextResponse.json(
      { error: "Erro ao atualizar cliente", details: error.message },
      { status: 500 },
    )
  }

  return NextResponse.json({ success: true })
}

export async function PATCH(request: Request) {
  const body = await request.json()
  const { id, ativo } = body as { id?: string; ativo?: boolean }

  if (!id) {
    return NextResponse.json({ error: "id é obrigatório" }, { status: 400 })
  }

  const supabase = await createClient()
  const auth = await verifyAdmin(supabase)
  if (auth.error) return auth.error

  const { error } = await supabase
    .from("clientes")
    .update({ ativo: ativo ?? true })
    .eq("id", id)

  if (error) {
    return NextResponse.json(
      { error: "Erro ao alterar status do cliente", details: error.message },
      { status: 500 },
    )
  }

  return NextResponse.json({ success: true })
}

export async function DELETE(request: Request) {
  const { searchParams } = new URL(request.url)
  const id = searchParams.get("id")
  const permanente = searchParams.get("permanente") === "true"

  if (!id) {
    return NextResponse.json({ error: "id é obrigatório" }, { status: 400 })
  }

  const supabase = await createClient()
  const auth = await verifyAdmin(supabase)
  if (auth.error) return auth.error

  if (permanente) {
    const { error } = await supabase.from("clientes").delete().eq("id", id)

    if (error) {
      return NextResponse.json(
        { error: "Erro ao excluir cliente", details: error.message },
        { status: 500 },
      )
    }

    return NextResponse.json({ success: true })
  }

  const { error } = await supabase
    .from("clientes")
    .update({ ativo: false })
    .eq("id", id)

  if (error) {
    return NextResponse.json(
      { error: "Erro ao desativar cliente", details: error.message },
      { status: 500 },
    )
  }

  return NextResponse.json({ success: true })
}
