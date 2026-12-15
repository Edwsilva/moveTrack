"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { Search, Users, Truck, DollarSign, ShieldCheck, User, X } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { NovoUsuarioForm } from "./novo-usuario-form"
import type { PerfilUsuario, StatusUsuario, Usuario } from "@/lib/types"

const PERFIL_CONFIG: Record<PerfilUsuario, { label: string; className: string; icon: React.ReactNode }> = {
  motorista: {
    label: "Motorista",
    className: "bg-blue-100 text-blue-700 border-blue-200",
    icon: <Truck className="h-3 w-3" />,
  },
  financas: {
    label: "Finanças",
    className: "bg-amber-100 text-amber-700 border-amber-200",
    icon: <DollarSign className="h-3 w-3" />,
  },
  admin: {
    label: "Admin",
    className: "bg-violet-100 text-violet-700 border-violet-200",
    icon: <ShieldCheck className="h-3 w-3" />,
  },
  user: {
    label: "Usuário",
    className: "bg-slate-100 text-slate-600 border-slate-200",
    icon: <User className="h-3 w-3" />,
  },
}

const STATUS_CONFIG: Record<StatusUsuario, { label: string; dot: string; className: string }> = {
  ativo: {
    label: "Ativo",
    dot: "bg-emerald-500",
    className: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  inativo: {
    label: "Inativo",
    dot: "bg-red-500",
    className: "bg-red-50 text-red-600 border-red-200",
  },
  convidado: {
    label: "Convidado",
    dot: "bg-gray-400",
    className: "bg-gray-50 text-gray-500 border-gray-200",
  },
}

interface UsuariosListaProps {
  usuarios: Usuario[]
  total: number
}

export function UsuariosLista({ usuarios, total }: UsuariosListaProps) {
  const router = useRouter()
  const [, startTransition] = useTransition()
  const [busca, setBusca] = useState("")

  const filtrados = usuarios.filter((u) => {
    const termo = busca.toLowerCase()
    return (
      u.nome.toLowerCase().includes(termo) ||
      (u.apelido?.toLowerCase().includes(termo) ?? false) ||
      (u.email?.toLowerCase().includes(termo) ?? false) ||
      (u.telefone?.includes(termo) ?? false)
    )
  })

  function handleSuccess() {
    startTransition(() => {
      router.refresh()
    })
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10">
            <Users className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900 leading-tight">
              Usuários
              <span className="ml-2 text-base font-medium text-muted-foreground">({total})</span>
            </h1>
            <p className="text-sm text-muted-foreground">Gerencie usuários e permissões</p>
          </div>
        </div>
        <NovoUsuarioForm onSuccess={handleSuccess} />
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground pointer-events-none" />
        <Input
          placeholder="Pesquisar por nome, e-mail ou telefone..."
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          className="pl-9 pr-9 h-10"
        />
        {busca && (
          <button
            onClick={() => setBusca("")}
            aria-label="Limpar busca"
            className="absolute right-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center text-muted-foreground hover:text-gray-700 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Resultado da busca */}
      {busca && (
        <p className="text-sm text-muted-foreground -mt-2">
          {filtrados.length} resultado{filtrados.length !== 1 ? "s" : ""} para &quot;{busca}&quot;
        </p>
      )}

      {/* Lista */}
      {filtrados.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed py-20 text-muted-foreground gap-3">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-muted">
            <Users className="h-7 w-7 opacity-40" />
          </div>
          <div className="text-center">
            <p className="text-sm font-medium text-gray-700">
              {busca ? "Nenhum usuário encontrado" : "Nenhum usuário cadastrado"}
            </p>
            <p className="text-xs text-muted-foreground mt-0.5">
              {busca ? "Tente outros termos de busca" : "Clique em + para adicionar o primeiro usuário"}
            </p>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border bg-white overflow-hidden divide-y">
          {filtrados.map((usuario) => {
            const status = STATUS_CONFIG[usuario.status]
            const acessoLabel = usuario.email ?? usuario.telefone ?? "–"

            return (
              <div
                key={usuario.id}
                className="flex flex-wrap items-center gap-2 px-3 py-4 sm:flex-nowrap sm:gap-4 sm:px-5 hover:bg-gray-50/80 transition-colors group"
              >
                {/* Avatar */}
                <Avatar className="h-11 w-11 shrink-0 ring-2 ring-white shadow-sm">
                  {usuario.avatar_url && (
                    <AvatarImage src={usuario.avatar_url} alt={usuario.nome} />
                  )}
                  <AvatarFallback
                    style={{ backgroundColor: usuario.cor }}
                    className="text-white font-bold text-sm"
                  >
                    {usuario.iniciais}
                  </AvatarFallback>
                </Avatar>

                {/* Nome + acesso */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-baseline gap-2 min-w-0">
                    <p className="font-semibold text-gray-900 truncate text-sm">
                      {usuario.nome}
                    </p>
                    {usuario.apelido && (
                      <span className="text-xs text-muted-foreground shrink-0 hidden sm:inline">
                        {usuario.apelido}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground truncate mt-0.5">{acessoLabel}</p>
                  <div className="mt-1 flex flex-wrap gap-1 md:hidden">
                    {usuario.perfis.map((p) => {
                      const cfg = PERFIL_CONFIG[p]
                      return (
                        <span
                          key={p}
                          className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium ${cfg.className}`}
                        >
                          {cfg.icon}
                        </span>
                      )
                    })}
                  </div>
                </div>

                {/* Perfis */}
                <div className="hidden md:flex flex-wrap gap-1.5 justify-end max-w-[220px]">
                  {usuario.perfis.map((p) => {
                    const cfg = PERFIL_CONFIG[p]
                    return (
                      <span
                        key={p}
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${cfg.className}`}
                      >
                        {cfg.icon}
                        {cfg.label}
                      </span>
                    )
                  })}
                </div>

                {/* Status */}
                <div className="shrink-0">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${status.className}`}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${status.dot}`} />
                    {status.label}
                  </span>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
