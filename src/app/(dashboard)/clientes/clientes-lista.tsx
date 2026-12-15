"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { Search, Users, Phone, Mail, MapPin, MoreVertical, Pencil, Trash2, User, Building2, Loader2 } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { toast } from "sonner"
import { ClienteForm } from "./cliente-form"
import type { Cliente } from "@/lib/types"

interface ClientesListaProps {
  clientes: Cliente[]
  total: number
}

export function ClientesLista({ clientes, total }: ClientesListaProps) {
  const router = useRouter()
  const [, startTransition] = useTransition()
  const [busca, setBusca] = useState("")
  const [formOpen, setFormOpen] = useState(false)
  const [clienteEditando, setClienteEditando] = useState<Cliente | null>(null)
  const [dialogExcluir, setDialogExcluir] = useState(false)
  const [clienteExcluindo, setClienteExcluindo] = useState<Cliente | null>(null)
  const [excluindo, setExcluindo] = useState(false)
  const [dialogDeletePermanente, setDialogDeletePermanente] = useState(false)
  const [clienteDeletePermanente, setClienteDeletePermanente] = useState<Cliente | null>(null)
  const [deletandoPermanente, setDeletandoPermanente] = useState(false)

  function handleSuccess() {
    startTransition(() => {
      router.refresh()
    })
  }

  function handleEdit(cliente: Cliente) {
    setClienteEditando(cliente)
    setFormOpen(true)
  }

  function handleToggleAtivoClick(cliente: Cliente) {
    setClienteExcluindo(cliente)
    setDialogExcluir(true)
  }

  async function handleConfirmToggleAtivo() {
    if (!clienteExcluindo) return

    setExcluindo(true)

    const reativando = !clienteExcluindo.ativo
    const res = reativando
      ? await fetch("/api/clientes", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: clienteExcluindo.id, ativo: true }),
        })
      : await fetch(`/api/clientes?id=${clienteExcluindo.id}`, { method: "DELETE" })

    if (!res.ok) {
      const data = await res.json()
      toast.error(data.error || `Erro ao ${reativando ? "reativar" : "desativar"} cliente`)
      setExcluindo(false)
      return
    }

    toast.success(reativando ? "Cliente reativado!" : "Cliente desativado!")
    setDialogExcluir(false)
    setClienteExcluindo(null)
    setExcluindo(false)
    handleSuccess()
  }

  function handleDeletePermanenteClick(cliente: Cliente) {
    setClienteDeletePermanente(cliente)
    setDialogDeletePermanente(true)
  }

  async function handleConfirmDeletePermanente() {
    if (!clienteDeletePermanente) return

    setDeletandoPermanente(true)
    const res = await fetch(`/api/clientes?id=${clienteDeletePermanente.id}&permanente=true`, { method: "DELETE" })

    if (!res.ok) {
      const data = await res.json()
      toast.error(data.error || "Erro ao excluir cliente")
      setDeletandoPermanente(false)
      return
    }

    toast.success("Cliente excluído permanentemente!")
    setDialogDeletePermanente(false)
    setClienteDeletePermanente(null)
    setDeletandoPermanente(false)
    handleSuccess()
  }

  function handleDialogFormClose(open: boolean) {
    setFormOpen(open)
    if (!open) setClienteEditando(null)
  }

  const filtrados = clientes.filter((c) => {
    const termo = busca.toLowerCase()
    return (
      c.nome.toLowerCase().includes(termo) ||
      (c.cpf?.toLowerCase().includes(termo) ?? false) ||
      (c.cnpj?.toLowerCase().includes(termo) ?? false) ||
      (c.telefone?.toLowerCase().includes(termo) ?? false) ||
      (c.email?.toLowerCase().includes(termo) ?? false)
    )
  })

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
              Clientes
              <span className="ml-2 text-base font-medium text-muted-foreground">({total})</span>
            </h1>
            <p className="text-sm text-muted-foreground">Gerencie seus clientes</p>
          </div>
        </div>
        <Button onClick={() => setFormOpen(true)} size="icon" className="h-11 w-11 rounded-full shadow-md">
          <Users className="h-5 w-5" />
          <span className="sr-only">Novo cliente</span>
        </Button>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground pointer-events-none" />
        <Input
          placeholder="Pesquisar por nome, CPF, CNPJ, telefone ou email..."
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          className="pl-9 pr-3 sm:pr-9 h-10"
        />
      </div>

      {/* Lista */}
      {filtrados.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed py-20 text-muted-foreground gap-3">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-muted">
            <Users className="h-7 w-7 opacity-40" />
          </div>
          <div className="text-center">
            <p className="text-sm font-medium text-gray-700">
              {busca ? "Nenhum cliente encontrado" : "Nenhum cliente cadastrado"}
            </p>
            <p className="text-xs text-muted-foreground mt-0.5">
              {busca ? "Tente outros termos de busca" : "Cadastre o primeiro cliente"}
            </p>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border bg-white overflow-hidden divide-y">
          {filtrados.map((cliente) => (
            <div
              key={cliente.id}
              className="flex flex-wrap items-center gap-2 px-3 py-4 sm:flex-nowrap sm:gap-4 sm:px-5 hover:bg-gray-50/80 transition-colors"
            >
              {/* Avatar */}
              <div className={`flex h-11 w-11 items-center justify-center rounded-xl shrink-0 ${
                cliente.tipo_cliente === "PJ" ? "bg-purple-100" : "bg-blue-100"
              }`}>
                {cliente.tipo_cliente === "PJ" ? (
                  <Building2 className="h-5 w-5 text-purple-600" />
                ) : (
                  <User className="h-5 w-5 text-blue-600" />
                )}
              </div>

              {/* Info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="font-semibold text-gray-900 truncate text-sm">
                    {cliente.nome}
                  </p>
                  <span className={`shrink-0 text-[10px] font-medium px-1.5 py-0.5 rounded ${
                    cliente.tipo_cliente === "PJ"
                      ? "bg-purple-100 text-purple-700"
                      : "bg-blue-100 text-blue-700"
                  }`}>
                    {cliente.tipo_cliente === "PJ" ? "CNPJ" : "CPF"}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 mt-1 text-xs text-muted-foreground">
                  {cliente.telefone && (
                    <span className="flex min-w-0 items-center gap-1 truncate">
                      <Phone className="h-3 w-3" />
                      {cliente.telefone}
                    </span>
                  )}
                  {cliente.email && (
                    <span className="flex items-center gap-1 truncate">
                      <Mail className="h-3 w-3 shrink-0" />
                      <span className="truncate">{cliente.email}</span>
                    </span>
                  )}
                </div>
              </div>

              {/* Endereço */}
              {cliente.endereco && (
                <div className="hidden md:flex items-center gap-1 text-xs text-muted-foreground max-w-[200px] truncate shrink-0">
                  <MapPin className="h-3 w-3 shrink-0" />
                  <span className="truncate">{cliente.endereco}</span>
                </div>
              )}

              {/* Status */}
              <div className="hidden shrink-0 sm:inline-flex">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${
                    cliente.ativo
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                      : "bg-red-50 text-red-600 border-red-200"
                  }`}
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${cliente.ativo ? "bg-emerald-500" : "bg-red-500"}`} />
                  {cliente.ativo ? "Ativo" : "Inativo"}
                </span>
              </div>

              {/* Menu */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="h-10 w-10 shrink-0 sm:h-8 sm:w-8">
                    <MoreVertical className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => handleEdit(cliente)}>
                    <Pencil className="mr-2 h-4 w-4" />
                    Editar
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => handleToggleAtivoClick(cliente)}
                    className={cliente.ativo ? "text-red-600 focus:text-red-600" : ""}
                  >
                    <Trash2 className="mr-2 h-4 w-4" />
                    {cliente.ativo ? "Desativar" : "Ativar"}
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => handleDeletePermanenteClick(cliente)}
                    className="text-red-600 focus:text-red-600"
                  >
                    <Trash2 className="mr-2 h-4 w-4" />
                    Excluir
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          ))}
        </div>
      )}

      {/* Formulário */}
      <ClienteForm
        open={formOpen}
        onOpenChange={handleDialogFormClose}
        cliente={clienteEditando}
        onSuccess={handleSuccess}
      />

      {/* Dialog de exclusão permanente */}
      <Dialog open={dialogDeletePermanente} onOpenChange={setDialogDeletePermanente}>
        <DialogContent className="w-[calc(100%-2rem)] sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Excluir Cliente</DialogTitle>
            <DialogDescription>
              Tem certeza que deseja excluir permanentemente o cliente <strong>{clienteDeletePermanente?.nome}</strong>?
              Esta ação não pode ser desfeita.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogDeletePermanente(false)} disabled={deletandoPermanente}>
              Cancelar
            </Button>
            <Button variant="destructive" onClick={handleConfirmDeletePermanente} disabled={deletandoPermanente}>
              {deletandoPermanente ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Excluindo...
                </>
              ) : (
                "Excluir"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog de confirmação de ativar/desativar */}
      <Dialog open={dialogExcluir} onOpenChange={setDialogExcluir}>
        <DialogContent className="w-[calc(100%-2rem)] sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {clienteExcluindo?.ativo ? "Desativar Cliente" : "Reativar Cliente"}
            </DialogTitle>
            <DialogDescription>
              {clienteExcluindo?.ativo
                ? `Tem certeza que deseja desativar o cliente ${clienteExcluindo.nome}? Ele não aparecerá mais nas listagens.`
                : `Tem certeza que deseja reativar o cliente ${clienteExcluindo?.nome}? Ele voltará a aparecer nas listagens.`}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogExcluir(false)} disabled={excluindo}>
              Cancelar
            </Button>
            <Button variant={clienteExcluindo?.ativo ? "destructive" : "default"} onClick={handleConfirmToggleAtivo} disabled={excluindo}>
              {excluindo ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  {clienteExcluindo?.ativo ? "Desativando..." : "Reativando..."}
                </>
              ) : (
                clienteExcluindo?.ativo ? "Desativar" : "Reativar"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
