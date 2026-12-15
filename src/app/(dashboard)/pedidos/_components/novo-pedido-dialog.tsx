"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { Loader2, ShoppingCart } from "lucide-react"
import { useForm } from "react-hook-form"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { novoPedidoSchema, type NovoPedidoInput } from "../_domain/pedido.schema"
import type { OpcoesNovoPedido } from "../_domain/pedido.types"
import { useCriarPedido } from "../_hooks/use-criar-pedido"
import {
  CampoObservacao,
  CampoPrioridade,
  CamposAgenda,
  CamposAtribuicao,
  CamposCliente,
  CamposItem,
} from "./novo-pedido-campos"

interface NovoPedidoDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  dataInicial: string
  hoje: string
  opcoes: OpcoesNovoPedido
  onCriado: (dataEntrega: string) => void
}

interface NovoPedidoFormProps {
  dataInicial: string
  hoje: string
  opcoes: OpcoesNovoPedido
  onCancelar: () => void
  onCriado: (dataEntrega: string) => void
}

function SecaoFormulario({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <fieldset className="space-y-3">
      <legend className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {titulo}
      </legend>
      {children}
    </fieldset>
  )
}

type AgendaInicial = Pick<NovoPedidoInput, "modoAgendamento" | "dataEntrega">

function valoresIniciaisAgenda(dataInicial: string, hoje: string): AgendaInicial {
  if (dataInicial > hoje) return { modoAgendamento: "futuro", dataEntrega: dataInicial }
  return { modoAgendamento: "hoje", dataEntrega: hoje }
}

function NovoPedidoForm({ dataInicial, hoje, opcoes, onCancelar, onCriado }: NovoPedidoFormProps) {
  const { criarPedido, salvando } = useCriarPedido()
  const form = useForm<NovoPedidoInput>({
    resolver: zodResolver(novoPedidoSchema),
    defaultValues: {
      ...valoresIniciaisAgenda(dataInicial, hoje),
      horaEntrega: "",
      endereco: "",
      complemento: "",
      tipo: "ENTREGA",
      quantidade: 1,
      observacao: "",
      urgente: false,
    },
  })

  async function onSubmit(input: NovoPedidoInput) {
    const criado = await criarPedido(input)
    if (!criado) return
    onCriado(input.dataEntrega)
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5" noValidate>
      <SecaoFormulario titulo="Cliente e local">
        <CamposCliente form={form} opcoes={opcoes} />
      </SecaoFormulario>

      <SecaoFormulario titulo="Agendamento">
        <CamposAgenda form={form} hoje={hoje} />
        <CamposAtribuicao form={form} opcoes={opcoes} />
        <CampoPrioridade form={form} />
      </SecaoFormulario>

      <SecaoFormulario titulo="Item">
        <CamposItem form={form} />
        <CampoObservacao form={form} />
      </SecaoFormulario>

      <DialogFooter className="gap-2 pt-1">
        <Button type="button" variant="outline" onClick={onCancelar} disabled={salvando}>
          Cancelar
        </Button>
        <Button type="submit" disabled={salvando} className="min-w-[120px]">
          {salvando && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          {salvando ? "Salvando..." : "Cadastrar"}
        </Button>
      </DialogFooter>
    </form>
  )
}

export function NovoPedidoDialog({
  open,
  onOpenChange,
  dataInicial,
  hoje,
  opcoes,
  onCriado,
}: NovoPedidoDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85dvh] w-[calc(100%-2rem)] max-w-xl overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
              <ShoppingCart className="h-5 w-5 text-primary" aria-hidden="true" />
            </div>
            <div>
              <DialogTitle className="text-lg">Novo Pedido</DialogTitle>
              <DialogDescription className="mt-0.5 text-xs">
                Preencha os dados para cadastrar um novo pedido
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <NovoPedidoForm
          dataInicial={dataInicial}
          hoje={hoje}
          opcoes={opcoes}
          onCancelar={() => onOpenChange(false)}
          onCriado={onCriado}
        />
      </DialogContent>
    </Dialog>
  )
}
