"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { CalendarClock, Loader2 } from "lucide-react"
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
import { Input } from "@/components/ui/input"
import { formatarDataBR } from "../_domain/datas"
import { reagendamentoSchema, type ReagendamentoInput } from "../_domain/reagendamento.schema"
import { useReagendarPedido } from "../_hooks/use-reagendar-pedido"
import { CampoFormulario, erroId } from "./campo-formulario"

interface PedidoReagendavel {
  id: string
  numero: string
  cliente: string
  dataEntrega: string
  horaEntrega?: string
}

interface ReagendarPedidoDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  pedido: PedidoReagendavel
  onReagendado: (dataEntrega: string) => void
}

interface ReagendarPedidoFormProps {
  pedido: PedidoReagendavel
  onCancelar: () => void
  onReagendado: (dataEntrega: string) => void
}

function ariaErro(id: string, erro: string | undefined) {
  return { "aria-invalid": Boolean(erro), "aria-describedby": erro ? erroId(id) : undefined }
}

function descreverAgendamentoAtual({ dataEntrega, horaEntrega }: PedidoReagendavel): string {
  if (!dataEntrega) return "Sem data definida"
  const data = formatarDataBR(dataEntrega)
  return horaEntrega ? `${data} às ${horaEntrega}` : data
}

function ReagendarPedidoForm({ pedido, onCancelar, onReagendado }: ReagendarPedidoFormProps) {
  const { reagendarPedido, salvando } = useReagendarPedido()
  const { register, handleSubmit, formState } = useForm<ReagendamentoInput>({
    resolver: zodResolver(reagendamentoSchema),
    defaultValues: {
      dataEntrega: pedido.dataEntrega,
      horaEntrega: pedido.horaEntrega ?? "",
    },
  })
  const { errors } = formState
  const idData = `reagendar-data-${pedido.id}`
  const idHora = `reagendar-hora-${pedido.id}`

  async function onSubmit(input: ReagendamentoInput) {
    const reagendado = await reagendarPedido(pedido.id, input)
    if (!reagendado) return
    onReagendado(input.dataEntrega)
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
      <p className="rounded-md bg-muted px-3 py-2 text-xs text-muted-foreground">
        Agendamento atual:{" "}
        <span className="font-medium text-foreground">{descreverAgendamentoAtual(pedido)}</span>
      </p>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <CampoFormulario id={idData} label="Nova data" obrigatorio erro={errors.dataEntrega?.message}>
          <Input
            id={idData}
            type="date"
            {...ariaErro(idData, errors.dataEntrega?.message)}
            {...register("dataEntrega")}
          />
        </CampoFormulario>

        <CampoFormulario id={idHora} label="Nova hora" erro={errors.horaEntrega?.message}>
          <Input
            id={idHora}
            type="time"
            {...ariaErro(idHora, errors.horaEntrega?.message)}
            {...register("horaEntrega")}
          />
        </CampoFormulario>
      </div>

      <DialogFooter className="gap-2">
        <Button type="button" variant="outline" onClick={onCancelar} disabled={salvando}>
          Cancelar
        </Button>
        <Button type="submit" disabled={salvando} className="min-w-[120px]">
          {salvando && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          {salvando ? "Salvando..." : "Reagendar"}
        </Button>
      </DialogFooter>
    </form>
  )
}

export function ReagendarPedidoDialog({
  open,
  onOpenChange,
  pedido,
  onReagendado,
}: ReagendarPedidoDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85dvh] w-[calc(100%-2rem)] max-w-md overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
              <CalendarClock className="h-5 w-5 text-primary" aria-hidden="true" />
            </div>
            <div>
              <DialogTitle className="text-lg">Reagendar pedido #{pedido.numero}</DialogTitle>
              <DialogDescription className="mt-0.5 text-xs">{pedido.cliente}</DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <ReagendarPedidoForm
          pedido={pedido}
          onCancelar={() => onOpenChange(false)}
          onReagendado={onReagendado}
        />
      </DialogContent>
    </Dialog>
  )
}
