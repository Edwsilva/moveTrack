"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { ArrowRightLeft, Loader2, Siren } from "lucide-react"
import { Controller, useForm } from "react-hook-form"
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { PedidoCompleto } from "@/lib/types"
import { priorizarPedidoSchema, type PriorizarPedidoInput } from "../_domain/pedido.schema"
import { usePriorizarPedido } from "../_hooks/use-priorizar-pedido"
import { CampoFormulario, erroId } from "./campo-formulario"

const ETAPAS = [
  "A viagem escolhida volta para Agendados, sem motorista.",
  "O motorista e o veículo dessa viagem passam para o pedido urgente.",
  "O pedido urgente vai para Em Andamento.",
]

interface PriorizarPedidoDialogProps {
  pedidoUrgente: PedidoCompleto | null
  viagensEmAndamento: PedidoCompleto[]
  onOpenChange: (open: boolean) => void
  onPriorizado: () => void
}

interface PriorizarPedidoFormProps {
  pedidoUrgente: PedidoCompleto
  viagensEmAndamento: PedidoCompleto[]
  onCancelar: () => void
  onPriorizado: () => void
}

function descreverViagem(pedido: PedidoCompleto): string {
  return `#${pedido.numero} · ${pedido.cliente} · ${pedido.motorista?.nome ?? ""}`
}

function SemViagens({ onCancelar }: { onCancelar: () => void }) {
  return (
    <div className="space-y-4">
      <p className="rounded-md bg-muted px-3 py-2 text-sm text-muted-foreground">
        Não há viagens em andamento com motorista neste dia para realocar.
      </p>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancelar}>
          Fechar
        </Button>
      </DialogFooter>
    </div>
  )
}

function PriorizarPedidoForm({
  pedidoUrgente,
  viagensEmAndamento,
  onCancelar,
  onPriorizado,
}: PriorizarPedidoFormProps) {
  const { priorizarPedido, priorizando } = usePriorizarPedido()
  const form = useForm<PriorizarPedidoInput>({
    resolver: zodResolver(priorizarPedidoSchema),
  })
  const erro = form.formState.errors.pedidoEmAndamentoId?.message

  async function onSubmit(input: PriorizarPedidoInput) {
    const priorizado = await priorizarPedido(pedidoUrgente.id, input)
    if (!priorizado) return
    onPriorizado()
  }

  if (viagensEmAndamento.length === 0) return <SemViagens onCancelar={onCancelar} />

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
      <CampoFormulario
        id="pedidoEmAndamentoId"
        label="Viagem em andamento que cederá o motorista"
        obrigatorio
        erro={erro}
      >
        <Controller
          control={form.control}
          name="pedidoEmAndamentoId"
          render={({ field }) => (
            <Select value={field.value} onValueChange={field.onChange}>
              <SelectTrigger
                id="pedidoEmAndamentoId"
                aria-invalid={Boolean(erro)}
                aria-describedby={erro ? erroId("pedidoEmAndamentoId") : undefined}
              >
                <SelectValue placeholder="Selecione a viagem" />
              </SelectTrigger>
              <SelectContent>
                {viagensEmAndamento.map((viagem) => (
                  <SelectItem key={viagem.id} value={viagem.id}>
                    {descreverViagem(viagem)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        />
      </CampoFormulario>

      <ol className="list-decimal space-y-1 pl-5 text-xs text-muted-foreground">
        {ETAPAS.map((etapa) => (
          <li key={etapa}>{etapa}</li>
        ))}
      </ol>

      <DialogFooter className="gap-2 pt-1">
        <Button type="button" variant="outline" onClick={onCancelar} disabled={priorizando}>
          Cancelar
        </Button>
        <Button type="submit" variant="destructive" disabled={priorizando} className="min-w-[120px]">
          {priorizando ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <ArrowRightLeft className="h-4 w-4" aria-hidden="true" />
          )}
          {priorizando ? "Priorizando..." : "Priorizar"}
        </Button>
      </DialogFooter>
    </form>
  )
}

export function PriorizarPedidoDialog({
  pedidoUrgente,
  viagensEmAndamento,
  onOpenChange,
  onPriorizado,
}: PriorizarPedidoDialogProps) {
  return (
    <Dialog open={pedidoUrgente !== null} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85dvh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-destructive/10">
              <Siren className="h-5 w-5 text-destructive" aria-hidden="true" />
            </div>
            <div>
              <DialogTitle className="text-lg">
                Priorizar pedido #{pedidoUrgente?.numero}
              </DialogTitle>
              <DialogDescription className="mt-0.5 text-xs">
                {pedidoUrgente?.cliente} · escolha de qual viagem o motorista será realocado
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {pedidoUrgente && (
          <PriorizarPedidoForm
            key={pedidoUrgente.id}
            pedidoUrgente={pedidoUrgente}
            viagensEmAndamento={viagensEmAndamento}
            onCancelar={() => onOpenChange(false)}
            onPriorizado={onPriorizado}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}
