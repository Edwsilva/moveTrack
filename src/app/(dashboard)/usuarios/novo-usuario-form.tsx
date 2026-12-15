"use client"

import { useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { toast } from "sonner"
import { UserPlus, Loader2, Truck, DollarSign, ShieldCheck, User, Mail, Phone, Tag, Copy, Check } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog"
import { normalizePhone } from "@/lib/auth-utils"
import type { PerfilUsuario, StatusUsuario } from "@/lib/types"

const PERFIS_CONFIG: { value: PerfilUsuario; label: string; icon: React.ReactNode; className: string; activeClassName: string }[] = [
  {
    value: "motorista",
    label: "Motorista",
    icon: <Truck className="h-4 w-4" />,
    className: "border-blue-200 text-blue-600 hover:bg-blue-50",
    activeClassName: "bg-blue-600 border-blue-600 text-white",
  },
  {
    value: "financas",
    label: "Finanças",
    icon: <DollarSign className="h-4 w-4" />,
    className: "border-amber-200 text-amber-600 hover:bg-amber-50",
    activeClassName: "bg-amber-500 border-amber-500 text-white",
  },
  {
    value: "admin",
    label: "Admin",
    icon: <ShieldCheck className="h-4 w-4" />,
    className: "border-violet-200 text-violet-600 hover:bg-violet-50",
    activeClassName: "bg-violet-600 border-violet-600 text-white",
  },
  {
    value: "user",
    label: "Usuário",
    icon: <User className="h-4 w-4" />,
    className: "border-slate-200 text-slate-600 hover:bg-slate-50",
    activeClassName: "bg-slate-600 border-slate-600 text-white",
  },
]

const STATUS_CONFIG: { value: StatusUsuario; label: string; dot: string; className: string; activeClassName: string }[] = [
  {
    value: "ativo",
    label: "Ativo",
    dot: "bg-emerald-500",
    className: "border-emerald-200 text-emerald-700 hover:bg-emerald-50",
    activeClassName: "bg-emerald-600 border-emerald-600 text-white",
  },
  {
    value: "inativo",
    label: "Inativo",
    dot: "bg-red-500",
    className: "border-red-200 text-red-600 hover:bg-red-50",
    activeClassName: "bg-red-600 border-red-600 text-white",
  },
]

const schema = z
  .object({
    nome: z.string().min(2, "Nome deve ter ao menos 2 caracteres"),
    apelido: z.string().optional(),
    email: z.string().email("E-mail inválido"),
    telefone: z.string().optional(),
    metodoLogin: z.enum(["email", "telefone"] as const),
    status: z.enum(["ativo", "inativo"] as const),
    perfil: z.enum(["motorista", "financas", "admin", "user"] as const),
  })
  .superRefine((data, ctx) => {
    if (
      data.metodoLogin === "telefone" &&
      normalizePhone(data.telefone ?? "").length < 10
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["telefone"],
        message: "Telefone é obrigatório para login por telefone",
      })
    }
  })

type FormData = z.infer<typeof schema>

function gerarIniciais(nome: string): string {
  return nome
    .split(" ")
    .filter((w) => !["da", "de", "do", "das", "dos", "e"].includes(w.toLowerCase()))
    .map((n) => n.charAt(0).toUpperCase())
    .slice(0, 2)
    .join("")
}

const CORES = [
  "#3b82f6", "#8b5cf6", "#10b981", "#f59e0b",
  "#ef4444", "#06b6d4", "#f97316", "#ec4899",
]

function corAleatoria(): string {
  return CORES[Math.floor(Math.random() * CORES.length)]
}

interface NovoUsuarioFormProps {
  onSuccess: () => void
}

export function NovoUsuarioForm({ onSuccess }: NovoUsuarioFormProps) {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [senhaInicial, setSenhaInicial] = useState<string | null>(null)
  const [senhaCopiada, setSenhaCopiada] = useState(false)

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    clearErrors,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      metodoLogin: "email",
      status: "ativo",
      perfil: "user",
    },
  })

  const perfilAtivo = watch("perfil")
  const statusAtivo = watch("status")
  const metodoLogin = watch("metodoLogin")

  function selecionarMetodoLogin(metodo: FormData["metodoLogin"]) {
    setValue("metodoLogin", metodo)
    clearErrors("telefone")
  }

  async function onSubmit(data: FormData) {
    setLoading(true)

    const response = await fetch("/api/usuarios", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        nome: data.nome,
        apelido: data.apelido || null,
        email: data.email,
        telefone: data.telefone ? normalizePhone(data.telefone) : null,
        metodoLogin: data.metodoLogin,
        status: data.status,
        perfis: [data.perfil],
        iniciais: gerarIniciais(data.nome),
        cor: corAleatoria(),
      }),
    })

    const result = await response.json()

    setLoading(false)

    if (!response.ok) {
      toast.error("Erro ao cadastrar usuário", { description: result.error || result.details })
      return
    }

    reset()
    setOpen(false)
    onSuccess()

    if (!result.senhaInicial) {
      toast.error("Usuário cadastrado, mas a senha inicial não foi gerada", {
        description: "Peça ao usuário para redefinir a senha pelo link 'Esqueci minha senha'.",
      })
      return
    }

    setSenhaCopiada(false)
    setSenhaInicial(result.senhaInicial)
  }

  async function copiarSenha() {
    if (!senhaInicial) return

    try {
      await navigator.clipboard.writeText(senhaInicial)
      setSenhaCopiada(true)
    } catch {
      toast.error("Não foi possível copiar a senha")
    }
  }

  return (
    <>
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="icon" className="h-11 w-11 rounded-full shadow-md">
          <UserPlus className="h-5 w-5" />
          <span className="sr-only">Novo usuário</span>
        </Button>
      </DialogTrigger>

      <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-3 mb-1">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
              <UserPlus className="h-5 w-5 text-primary" />
            </div>
            <div>
              <DialogTitle className="text-lg">Novo Usuário</DialogTitle>
              <DialogDescription className="text-xs mt-0.5">
                Preencha os dados para cadastrar um novo usuário
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5 pt-1">
          {/* Dados básicos */}
          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Dados pessoais
            </p>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {/* Nome */}
              <div className="col-span-2 space-y-1.5">
                <label className="text-sm font-medium text-gray-700">
                  Nome completo <span className="text-destructive">*</span>
                </label>
                <Input
                  {...register("nome")}
                  placeholder="Ex: João da Silva"
                  className={errors.nome ? "border-destructive" : ""}
                />
                {errors.nome && (
                  <p className="text-xs text-destructive">{errors.nome.message}</p>
                )}
              </div>

              {/* Apelido */}
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-gray-700 flex items-center gap-1.5">
                  <Tag className="h-3.5 w-3.5 text-muted-foreground" />
                  Apelido
                </label>
                <Input {...register("apelido")} placeholder="Ex: João" />
              </div>

              {/* Telefone */}
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-gray-700 flex items-center gap-1.5">
                  <Phone className="h-3.5 w-3.5 text-muted-foreground" />
                  Telefone
                  {metodoLogin === "telefone" && (
                    <span className="text-destructive">*</span>
                  )}
                </label>
                <Input
                  {...register("telefone")}
                  placeholder="(21) 99999-9999"
                  className={errors.telefone ? "border-destructive" : ""}
                />
                {errors.telefone && (
                  <p className="text-xs text-destructive">{errors.telefone.message}</p>
                )}
              </div>

              {/* E-mail */}
              <div className="col-span-2 space-y-1.5">
                <label className="text-sm font-medium text-gray-700 flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5 text-muted-foreground" />
                  E-mail <span className="text-destructive">*</span>
                </label>
                <Input
                  {...register("email")}
                  type="email"
                  placeholder="joao@empresa.com"
                  className={errors.email ? "border-destructive" : ""}
                />
                {errors.email ? (
                  <p className="text-xs text-destructive">{errors.email.message}</p>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    Usado para recuperar a senha.
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Separador */}
          <div className="border-t" />

          {/* Forma de login */}
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Forma de login
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => selecionarMetodoLogin("email")}
                aria-pressed={metodoLogin === "email"}
                className={`inline-flex items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-sm font-medium transition-all ${
                  metodoLogin === "email"
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-input text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                }`}
              >
                <Mail className="h-4 w-4" />
                E-mail
              </button>
              <button
                type="button"
                onClick={() => selecionarMetodoLogin("telefone")}
                aria-pressed={metodoLogin === "telefone"}
                className={`inline-flex items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-sm font-medium transition-all ${
                  metodoLogin === "telefone"
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-input text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                }`}
              >
                <Phone className="h-4 w-4" />
                Telefone
              </button>
            </div>
            <p className="text-xs text-muted-foreground">
              {metodoLogin === "email"
                ? "O usuário fará login com e-mail e senha inicial, exibida após o cadastro."
                : "O usuário fará login com telefone e senha inicial, exibida após o cadastro."}
            </p>
          </div>

          {/* Separador */}
          <div className="border-t" />

          {/* Status */}
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Status
            </p>
            <div className="grid grid-cols-2 gap-2">
              {STATUS_CONFIG.map((s) => {
                const selected = statusAtivo === s.value
                return (
                  <button
                    key={s.value}
                    type="button"
                    onClick={() => setValue("status", s.value)}
                    className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border px-1.5 py-2 text-xs font-semibold transition-all sm:px-3 ${
                      selected ? s.activeClassName : s.className
                    }`}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${selected ? "bg-white/80" : s.dot}`} />
                    {s.label}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Perfil */}
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Perfil <span className="text-destructive normal-case">*</span>
            </p>
            <div className="grid grid-cols-2 gap-2">
              {PERFIS_CONFIG.map((p) => {
                const selected = perfilAtivo === p.value
                return (
                  <button
                    key={p.value}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setValue("perfil", p.value)}
                    className={`inline-flex items-center gap-2 rounded-lg border px-2.5 py-2.5 text-sm font-medium transition-all sm:px-3 ${
                      selected ? p.activeClassName : p.className
                    }`}
                  >
                    {p.icon}
                    {p.label}
                    {selected && (
                      <span className="ml-auto h-2 w-2 rounded-full bg-white/60" />
                    )}
                  </button>
                )
              })}
            </div>
          </div>

          <DialogFooter className="pt-1">
            <Button
              type="button"
              variant="outline"
              onClick={() => { reset(); setOpen(false) }}
              disabled={loading}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={loading} className="min-w-[100px]">
              {loading ? (
                <span className="inline-flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Salvando...
                </span>
              ) : (
                "Cadastrar"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>

    <Dialog
      open={senhaInicial !== null}
      onOpenChange={(aberto) => {
        if (!aberto) setSenhaInicial(null)
      }}
    >
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Usuário cadastrado</DialogTitle>
          <DialogDescription>
            Anote a senha inicial e repasse ao usuário. Ela não será exibida
            novamente.
          </DialogDescription>
        </DialogHeader>

        <div className="flex items-center justify-between gap-2 rounded-lg border bg-muted px-3 py-2.5">
          <code className="break-all font-mono text-sm font-semibold tracking-widest">
            {senhaInicial}
          </code>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={copiarSenha}
            className="shrink-0"
          >
            {senhaCopiada ? (
              <Check className="mr-1.5 h-3.5 w-3.5" />
            ) : (
              <Copy className="mr-1.5 h-3.5 w-3.5" />
            )}
            {senhaCopiada ? "Copiada" : "Copiar"}
          </Button>
        </div>

          <DialogFooter>
            <Button type="button" onClick={() => setSenhaInicial(null)}>
              Entendi
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
