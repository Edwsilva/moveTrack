"use client"

import { Controller, type UseFormReturn } from "react-hook-form"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { PedidoCompleto } from "@/lib/types"
import type { CancelarPedidoInput } from "../_domain/pedido.cancelamento"
import { CampoFormulario, erroId } from "./campo-formulario"

const CAMPO_ID = "nova-viagem"
const NENHUMA = "__nenhuma__"

interface CampoNovaViagemProps {
  form: UseFormReturn<CancelarPedidoInput>
  motoristaNome: string
  viagens: PedidoCompleto[]
}

function rotuloViagem(viagem: PedidoCompleto): string {
  const atual = viagem.motorista ? ` (hoje com ${viagem.motorista.nome})` : ""
  return `#${viagem.numero} · ${viagem.cliente}${atual}`
}

export function CampoNovaViagem({ form, motoristaNome, viagens }: CampoNovaViagemProps) {
  const erro = form.formState.errors.novaViagemId?.message
  const ajudaId = `${CAMPO_ID}-ajuda`

  return (
    <CampoFormulario id={CAMPO_ID} label={`Nova viagem para ${motoristaNome}`} erro={erro}>
      <Controller
        control={form.control}
        name="novaViagemId"
        render={({ field }) => (
          <Select
            value={field.value ?? NENHUMA}
            onValueChange={(valor) => field.onChange(valor === NENHUMA ? undefined : valor)}
          >
            <SelectTrigger
              id={CAMPO_ID}
              className="w-full"
              aria-invalid={Boolean(erro)}
              aria-describedby={erro ? `${ajudaId} ${erroId(CAMPO_ID)}` : ajudaId}
            >
              <SelectValue placeholder="Não atribuir agora" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NENHUMA}>Não atribuir agora</SelectItem>
              {viagens.map((viagem) => (
                <SelectItem key={viagem.id} value={viagem.id}>
                  {rotuloViagem(viagem)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      />
      <p id={ajudaId} className="text-xs text-muted-foreground">
        Viagens agendadas do mesmo dia que podem ir para este motorista.
      </p>
    </CampoFormulario>
  )
}
