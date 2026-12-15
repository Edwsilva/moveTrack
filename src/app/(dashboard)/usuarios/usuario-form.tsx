"use client"

import { useEffect, useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { toast } from "sonner"
import { Pencil, Loader2, Mail, Phone, Tag } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog"
import { formatPhone, normalizePhone } from "@/lib/auth-utils"
import { PERFIS_CONFIG, STATUS_CONFIG, gerarIniciais } from "./usuario-constantes"
import type { Usuario } from "@/lib/types"

const schema = z
  .object({
    nome: z.string().min(2, "Nome deve ter ao menos 2 caracteres"),
    apelido: z.string().optional(),
    email: z.string().email("E-mail inválido"),
    telefone: z.string().optional(),
    status: z.enum(["ativo", "inativo"] as const),
    perfil: z.enum(["motorista", "financas", "admin", "user"] as const),
  })
  .superRefine((data, ctx) => {
    if (data.telefone && normalizePhone(data.telefone).length < 10) {
      ctx.addIssue({
        code: "custom",
        path: ["telefone"],
        message: "Telefone deve ter pelo menos 10 dígitos",
      })
    }
  })

type FormData = z.infer<typeof schema>

interface UsuarioFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  usuario: Usuario | null
  onSuccess: () => void
}

export function UsuarioForm({ open, onOpenChange, usuario, onSuccess }: UsuarioFormProps) {
  const [loading, setLoading] = useState(false)

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { status: "ativo", perfil: "user" },
  })

  const perfilAtivo = watch("perfil")
  const statusAtivo = watch("status")

  useEffect(() => {
    if (!open || !usuario) return

    reset({
      nome: usuario.nome,
      apelido: usuario.apelido ?? "",
      email: usuario.email ?? "",
      telefone: usuario.telefone ? formatPhone(usuario.telefone) : "",
      status: usuario.status === "inativo" ? "inativo" : "ativo",
      perfil: usuario.perfis[0] ?? "user",
    })
  }, [open, usuario, reset])

  async function onSubmit(data: FormData) {
    if (!usuario) return

    setLoading(true)

    try {
      const response = await fetch("/api/usuarios", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: usuario.id,
          nome: data.nome,
          apelido: data.apelido || null,
          email: data.email,
          telefone: data.telefone ? normalizePhone(data.telefone) : null,
          status: data.status,
          perfis: [data.perfil],
          iniciais: gerarIniciais(data.nome),
        }),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || result.details || "Erro desconhecido")
      }

      toast.success("Usuário atualizado com sucesso!")
      onOpenChange(false)
      onSuccess()
    } catch (error) {
      toast.error("Erro ao atualizar usuário", {
        description: error instanceof Error ? error.message : "Tente novamente",
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-3 mb-1">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
              <Pencil className="h-5 w-5 text-primary" />
            </div>
            <div>
              <DialogTitle className="text-lg">Editar Usuário</DialogTitle>
              <DialogDescription className="text-xs mt-0.5">
                Altere os dados, o perfil e o status do usuário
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
                    Usado para acessar o sistema.
                  </p>
                )}
              </div>
            </div>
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
                    aria-pressed={selected}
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
              onClick={() => onOpenChange(false)}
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
                "Salvar"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
