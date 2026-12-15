"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { Loader2, XCircle } from "lucide-react"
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
import type { Motorista, PedidoCompleto } from "@/lib/types"
import { cn } from "@/lib/utils"
import { cancelarPedidoSchema, type CancelarPedidoInput } from "../_domain/pedido.cancelamento"
import { useCancelarPedido } from "../_hooks/use-cancelar-pedido"
import { CampoFormulario, erroId } from "./campo-formulario"
import { CampoNovaViagem } from "./campo-nova-viagem"

const CAMPO_MOTIVO_ID = "motivo-cancelamento"

interface CancelarPedidoDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  pedidoId: string
  numero: string
  cliente: string
  motorista?: Motorista
  viagensDisponiveis: PedidoCompleto[]
  onCancelado: () => void
}

interface CancelarPedidoFormProps {
  pedidoId: string
  motorista?: Motorista
  viagensDisponiveis: PedidoCompleto[]
  onFechar: () => void
  onCancelado: () => void
}

function CancelarPedidoForm({
  pedidoId,
  motorista,
  viagensDisponiveis,
  onFechar,
  onCancelado,
}: CancelarPedidoFormProps) {
  const { cancelarPedido, cancelando } = useCancelarPedido()
  const form = useForm<CancelarPedidoInput>({
    resolver: zodResolver(cancelarPedidoSchema),
    defaultValues: { motivo: "" },
  })
  const erroMotivo = form.formState.errors.motivo?.message

  async function onSubmit(input: CancelarPedidoInput) {
    const cancelado = await cancelarPedido(pedidoId, input)
    if (!cancelado) return
    onCancelado()
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
      <CampoFormulario id={CAMPO_MOTIVO_ID} label="Motivo do cancelamento" obrigatorio erro={erroMotivo}>
        <textarea
          id={CAMPO_MOTIVO_ID}
          rows={3}
          placeholder="Ex.: cliente desistiu da entrega"
          aria-invalid={Boolean(erroMotivo)}
          aria-describedby={erroMotivo ? erroId(CAMPO_MOTIVO_ID) : undefined}
          className={cn(
            "flex w-full resize-none rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50",
            erroMotivo && "border-destructive",
          )}
          {...form.register("motivo")}
        />
      </CampoFormulario>

      {motorista && viagensDisponiveis.length > 0 && (
        <CampoNovaViagem form={form} motoristaNome={motorista.nome} viagens={viagensDisponiveis} />
      )}

      <DialogFooter className="gap-2">
        <Button type="button" variant="outline" onClick={onFechar} disabled={cancelando}>
          Voltar
        </Button>
        <Button type="submit" variant="destructive" disabled={cancelando} className="min-w-[160px]">
          {cancelando && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          {cancelando ? "Cancelando..." : "Cancelar pedido"}
        </Button>
      </DialogFooter>
    </form>
  )
}

export function CancelarPedidoDialog({
  open,
  onOpenChange,
  pedidoId,
  numero,
  cliente,
  motorista,
  viagensDisponiveis,
  onCancelado,
}: CancelarPedidoDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85dvh] w-[calc(100%-2rem)] max-w-md overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-destructive/10">
              <XCircle className="h-5 w-5 text-destructive" aria-hidden="true" />
            </div>
            <div>
              <DialogTitle className="text-lg">Cancelar pedido #{numero}</DialogTitle>
              <DialogDescription className="mt-0.5 text-xs">
                O pedido de {cliente} irá para a coluna Cancelados.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {open && (
          <CancelarPedidoForm
            pedidoId={pedidoId}
            motorista={motorista}
            viagensDisponiveis={viagensDisponiveis}
            onFechar={() => onOpenChange(false)}
            onCancelado={onCancelado}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}
