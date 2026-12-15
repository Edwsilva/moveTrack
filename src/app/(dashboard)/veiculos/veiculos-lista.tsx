"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { Search, Truck, UserCheck, UserX, ChevronDown, Loader2 } from "lucide-react"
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
import { toast } from "sonner"
import { NovoVeiculoForm } from "./novo-veiculo-form"
import type { Veiculo, Usuario } from "@/lib/types"

interface VeiculoComMotorista extends Veiculo {
  motorista_nome: string | null
  motorista_id: string | null
}

interface VeiculosListaProps {
  veiculos: VeiculoComMotorista[]
  motoristas: Usuario[]
  total: number
}

export function VeiculosLista({ veiculos, motoristas, total }: VeiculosListaProps) {
  const router = useRouter()
  const [, startTransition] = useTransition()
  const [busca, setBusca] = useState("")
  const [dialogOpen, setDialogOpen] = useState(false)
  const [veiculoSelecionado, setVeiculoSelecionado] = useState<VeiculoComMotorista | null>(null)
  const [motoristaId, setMotoristaId] = useState<string>("")
  const [salvando, setSalvando] = useState(false)

  function handleSuccess() {
    startTransition(() => {
      router.refresh()
    })
  }

  const filtrados = veiculos.filter((v) => {
    const termo = busca.toLowerCase()
    return (
      v.nome.toLowerCase().includes(termo) ||
      v.placa.toLowerCase().includes(termo) ||
      (v.modelo?.toLowerCase().includes(termo) ?? false) ||
      (v.motorista_nome?.toLowerCase().includes(termo) ?? false)
    )
  })

  function handleAssignClick(veiculo: VeiculoComMotorista) {
    setVeiculoSelecionado(veiculo)
    setMotoristaId(veiculo.motorista_id ?? "")
    setDialogOpen(true)
  }

  async function handleSave() {
    if (!veiculoSelecionado) return

    setSalvando(true)

    try {
      if (motoristaId) {
        const res = await fetch("/api/veiculos-vinculo", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            usuario_id: motoristaId,
            veiculo_id: veiculoSelecionado.id,
          }),
        })

        if (!res.ok) {
          const data = await res.json()
          toast.error(data.error || "Erro ao vincular motorista")
          return
        }

        toast.success("Motorista vinculado com sucesso!")
      } else {
        const res = await fetch(
          `/api/veiculos-vinculo?usuario_id=${veiculoSelecionado.motorista_id}`,
          { method: "DELETE" },
        )

        if (!res.ok) {
          const data = await res.json()
          toast.error(data.error || "Erro ao desvincular motorista")
          return
        }

        toast.success("Motorista desvinculado com sucesso!")
      }

      setDialogOpen(false)
      setVeiculoSelecionado(null)
      setMotoristaId("")

      startTransition(() => {
        router.refresh()
      })
    } catch {
      toast.error("Erro ao salvar")
    } finally {
      setSalvando(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10">
            <Truck className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900 leading-tight">
              Veículos
              <span className="ml-2 text-base font-medium text-muted-foreground">({total})</span>
            </h1>
            <p className="text-sm text-muted-foreground">Gerencie a frota e vincule motoristas</p>
          </div>
        </div>
        <NovoVeiculoForm onSuccess={handleSuccess} />
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground pointer-events-none" />
        <Input
          placeholder="Pesquisar por nome, placa, modelo ou motorista..."
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          className="pl-9 pr-3 sm:pr-9 h-10"
        />
      </div>

      {/* Lista */}
      {filtrados.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed py-20 text-muted-foreground gap-3">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-muted">
            <Truck className="h-7 w-7 opacity-40" />
          </div>
          <div className="text-center">
            <p className="text-sm font-medium text-gray-700">
              {busca ? "Nenhum veículo encontrado" : "Nenhum veículo cadastrado"}
            </p>
            <p className="text-xs text-muted-foreground mt-0.5">
              {busca ? "Tente outros termos de busca" : "Cadastre o primeiro veículo no banco de dados"}
            </p>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border bg-white overflow-hidden divide-y">
          {filtrados.map((veiculo) => (
            <div
              key={veiculo.id}
              className="flex flex-wrap items-center gap-2 px-3 py-4 sm:flex-nowrap sm:gap-4 sm:px-5 hover:bg-gray-50/80 transition-colors"
            >
              {/* Icon */}
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-100 shrink-0">
                <Truck className="h-5 w-5 text-blue-600" />
              </div>

              {/* Info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-baseline gap-2">
                  <p className="font-semibold text-gray-900 truncate text-sm">
                    {veiculo.nome}
                  </p>
                  {veiculo.modelo && (
                    <span className="text-xs text-muted-foreground shrink-0 hidden sm:inline">
                      {veiculo.modelo}
                    </span>
                  )}
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Placa: {veiculo.placa}
                </p>
                <p className="mt-0.5 truncate text-xs text-muted-foreground lg:hidden">
                  {veiculo.motorista_nome ?? "Sem motorista"}
                </p>
              </div>

              {/* Motorista */}
              <div className="hidden shrink-0 lg:inline-flex">
                {veiculo.motorista_nome ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
                    <UserCheck className="h-3 w-3" />
                    {veiculo.motorista_nome}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 bg-gray-50 px-2.5 py-1 text-xs font-medium text-gray-500">
                    <UserX className="h-3 w-3" />
                    Sem motorista
                  </span>
                )}
              </div>

              {/* Status */}
              <div className="shrink-0">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${
                    veiculo.ativo
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                      : "bg-red-50 text-red-600 border-red-200"
                  }`}
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${veiculo.ativo ? "bg-emerald-500" : "bg-red-500"}`} />
                  {veiculo.ativo ? "Ativo" : "Inativo"}
                </span>
              </div>

              {/* Botão vincular */}
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleAssignClick(veiculo)}
                className="h-10 shrink-0 gap-1.5 sm:h-8"
              >
                Vincular
                <ChevronDown className="h-3 w-3" />
              </Button>
            </div>
          ))}
        </div>
      )}

      {/* Dialog de vinculação */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="w-[calc(100%-2rem)] sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Vincular Motorista</DialogTitle>
            <DialogDescription>
              Selecione o motorista para o veículo{" "}
              <strong>{veiculoSelecionado?.nome}</strong> ({veiculoSelecionado?.placa}).
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">Motorista</label>
              <select
                key={`${veiculoSelecionado?.id}-${dialogOpen}`}
                value={motoristaId}
                onChange={(e) => setMotoristaId(e.target.value)}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <option value="">Selecione um motorista</option>
                {motoristas.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.nome}
                  </option>
                ))}
              </select>
            </div>

            {veiculoSelecionado?.motorista_id && (
              <p className="text-xs text-muted-foreground">
                O motorista atual será desvinculado automaticamente.
              </p>
            )}
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDialogOpen(false)}
              disabled={salvando}
            >
              Cancelar
            </Button>
            <Button onClick={handleSave} disabled={salvando}>
              {salvando ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Salvando...
                </>
              ) : motoristaId ? (
                "Vincular"
              ) : (
                "Desvincular"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
