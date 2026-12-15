"use client"

import { cva } from "class-variance-authority"
import { CalendarClock, Zap, type LucideIcon } from "lucide-react"
import { Controller, type UseFormReturn } from "react-hook-form"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { somarDias } from "../_domain/datas"
import { enderecoDoCliente } from "../_domain/pedido.mappers"
import {
  TIPOS_ENTREGA,
  type ModoAgendamento,
  type NovoPedidoInput,
} from "../_domain/pedido.schema"
import type { OpcoesNovoPedido } from "../_domain/pedido.types"
import { CampoFormulario, erroId } from "./campo-formulario"

const NENHUM = "__nenhum__"

interface CamposProps {
  form: UseFormReturn<NovoPedidoInput>
}

interface CamposComOpcoesProps extends CamposProps {
  opcoes: OpcoesNovoPedido
}

function ariaErro(id: string, erro: string | undefined) {
  return { "aria-invalid": Boolean(erro), "aria-describedby": erro ? erroId(id) : undefined }
}

export function CamposCliente({ form, opcoes }: CamposComOpcoesProps) {
  const { control, register, setValue, formState } = form
  const { errors } = formState

  function handleClienteChange(clienteId: string, onChange: (valor: string) => void) {
    onChange(clienteId)
    const cliente = opcoes.clientes.find((c) => c.id === clienteId)
    if (!cliente) return

    setValue("endereco", enderecoDoCliente(cliente), { shouldValidate: true })
    setValue("complemento", cliente.complemento ?? "")
  }

  return (
    <div className="grid gap-3">
      <CampoFormulario id="clienteId" label="Cliente" obrigatorio erro={errors.clienteId?.message}>
        <Controller
          control={control}
          name="clienteId"
          render={({ field }) => (
            <Select
              value={field.value}
              onValueChange={(valor) => handleClienteChange(valor, field.onChange)}
            >
              <SelectTrigger id="clienteId" {...ariaErro("clienteId", errors.clienteId?.message)}>
                <SelectValue placeholder="Selecione o cliente" />
              </SelectTrigger>
              <SelectContent>
                {opcoes.clientes.map((cliente) => (
                  <SelectItem key={cliente.id} value={cliente.id}>
                    {cliente.nome}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        />
      </CampoFormulario>

      <CampoFormulario id="endereco" label="Endereço de entrega" obrigatorio erro={errors.endereco?.message}>
        <Input
          id="endereco"
          placeholder="Rua, número, bairro, cidade"
          {...ariaErro("endereco", errors.endereco?.message)}
          {...register("endereco")}
        />
      </CampoFormulario>

      <CampoFormulario id="complemento" label="Complemento" erro={errors.complemento?.message}>
        <Input
          id="complemento"
          placeholder="Ex: Cozinha, portão 2"
          {...ariaErro("complemento", errors.complemento?.message)}
          {...register("complemento")}
        />
      </CampoFormulario>
    </div>
  )
}

const modoVariants = cva(
  "flex min-w-[130px] flex-1 items-center justify-center gap-1.5 rounded-md px-3 py-2 text-sm font-medium transition-colors",
  {
    variants: {
      ativo: {
        true: "bg-foreground text-background shadow-sm",
        false: "text-muted-foreground hover:text-foreground",
      },
    },
  },
)

const MODOS: { valor: ModoAgendamento; label: string; icone: LucideIcon }[] = [
  { valor: "hoje", label: "Para hoje", icone: Zap },
  { valor: "futuro", label: "Agendar data futura", icone: CalendarClock },
]

interface CamposAgendaProps extends CamposProps {
  hoje: string
}

export function CamposAgenda({ form, hoje }: CamposAgendaProps) {
  const { register, setValue, getValues, watch, formState } = form
  const { errors } = formState
  const modo = watch("modoAgendamento")
  const amanha = somarDias(hoje, 1)
  const agendandoFuturo = modo === "futuro"

  function selecionarModo(novoModo: ModoAgendamento) {
    setValue("modoAgendamento", novoModo)
    if (novoModo === "hoje") return setValue("dataEntrega", hoje, { shouldValidate: true })
    if (getValues("dataEntrega") > hoje) return
    setValue("dataEntrega", amanha, { shouldValidate: true })
  }

  return (
    <div className="grid gap-3">
      <div
        role="radiogroup"
        aria-label="Quando será a viagem"
        className="flex flex-wrap gap-1 rounded-lg border bg-muted/40 p-1"
      >
        {MODOS.map(({ valor, label, icone: Icone }) => (
          <button
            key={valor}
            type="button"
            role="radio"
            aria-checked={modo === valor}
            onClick={() => selecionarModo(valor)}
            className={modoVariants({ ativo: modo === valor })}
          >
            <Icone className="h-4 w-4" aria-hidden="true" />
            {label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <CampoFormulario id="dataEntrega" label="Data" obrigatorio erro={errors.dataEntrega?.message}>
          <Input
            id="dataEntrega"
            type="date"
            min={agendandoFuturo ? amanha : hoje}
            readOnly={!agendandoFuturo}
            {...ariaErro("dataEntrega", errors.dataEntrega?.message)}
            {...register("dataEntrega")}
          />
        </CampoFormulario>

        <CampoFormulario id="horaEntrega" label="Hora" erro={errors.horaEntrega?.message}>
          <Input
            id="horaEntrega"
            type="time"
            {...ariaErro("horaEntrega", errors.horaEntrega?.message)}
            {...register("horaEntrega")}
          />
        </CampoFormulario>
      </div>

      {agendandoFuturo && (
        <p className="text-xs text-muted-foreground">
          A viagem fica na lista de agendadas e aparece no quadro conforme a data se aproxima.
        </p>
      )}
    </div>
  )
}

const PRIORIDADES = [
  { valor: "normal", label: "Normal" },
  { valor: "urgente", label: "Urgente" },
] as const

export function CampoPrioridade({ form }: CamposProps) {
  return (
    <CampoFormulario id="urgente" label="Prioridade">
      <Controller
        control={form.control}
        name="urgente"
        render={({ field }) => (
          <Select
            value={field.value ? "urgente" : "normal"}
            onValueChange={(valor) => field.onChange(valor === "urgente")}
          >
            <SelectTrigger id="urgente">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PRIORIDADES.map((prioridade) => (
                <SelectItem key={prioridade.valor} value={prioridade.valor}>
                  {prioridade.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      />
    </CampoFormulario>
  )
}

export function CamposItem({ form }: CamposProps) {
  const { control, register, formState } = form
  const { errors } = formState

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      <CampoFormulario id="tipo" label="Tipo" obrigatorio erro={errors.tipo?.message}>
        <Controller
          control={control}
          name="tipo"
          render={({ field }) => (
            <Select value={field.value} onValueChange={field.onChange}>
              <SelectTrigger id="tipo" {...ariaErro("tipo", errors.tipo?.message)}>
                <SelectValue placeholder="Tipo" />
              </SelectTrigger>
              <SelectContent>
                {TIPOS_ENTREGA.map((tipo) => (
                  <SelectItem key={tipo} value={tipo}>
                    {tipo === "ENTREGA" ? "Entrega" : "Coleta"}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        />
      </CampoFormulario>

      <CampoFormulario id="quantidade" label="Quantidade" obrigatorio erro={errors.quantidade?.message}>
        <Input
          id="quantidade"
          type="number"
          inputMode="numeric"
          min={1}
          step={1}
          {...ariaErro("quantidade", errors.quantidade?.message)}
          {...register("quantidade", { valueAsNumber: true })}
        />
      </CampoFormulario>

      <CampoFormulario id="volumeLitros" label="Volume (L)" obrigatorio erro={errors.volumeLitros?.message}>
        <Input
          id="volumeLitros"
          type="number"
          inputMode="decimal"
          min={0}
          step="any"
          placeholder="10000"
          {...ariaErro("volumeLitros", errors.volumeLitros?.message)}
          {...register("volumeLitros", { valueAsNumber: true })}
        />
      </CampoFormulario>
    </div>
  )
}

interface SelectOpcionalProps {
  id: "motoristaId" | "veiculoId"
  label: string
  placeholder: string
  form: UseFormReturn<NovoPedidoInput>
  itens: { id: string; label: string }[]
}

function SelectOpcional({ id, label, placeholder, form, itens }: SelectOpcionalProps) {
  const erro = form.formState.errors[id]?.message

  return (
    <CampoFormulario id={id} label={label} erro={erro}>
      <Controller
        control={form.control}
        name={id}
        render={({ field }) => (
          <Select
            value={field.value ?? NENHUM}
            onValueChange={(valor) => field.onChange(valor === NENHUM ? undefined : valor)}
          >
            <SelectTrigger id={id} {...ariaErro(id, erro)}>
              <SelectValue placeholder={placeholder} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NENHUM}>{placeholder}</SelectItem>
              {itens.map((item) => (
                <SelectItem key={item.id} value={item.id}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      />
    </CampoFormulario>
  )
}

export function CamposAtribuicao({ form, opcoes }: CamposComOpcoesProps) {
  const motoristas = opcoes.motoristas.map((m) => ({ id: m.id, label: m.nome }))
  const veiculos = opcoes.veiculos.map((v) => ({ id: v.id, label: `${v.nome} (${v.placa})` }))

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <SelectOpcional
        id="motoristaId"
        label="Motorista"
        placeholder="Sem motorista"
        form={form}
        itens={motoristas}
      />
      <SelectOpcional
        id="veiculoId"
        label="Veículo"
        placeholder="Sem veículo"
        form={form}
        itens={veiculos}
      />
    </div>
  )
}

export function CampoObservacao({ form }: CamposProps) {
  const erro = form.formState.errors.observacao?.message

  return (
    <CampoFormulario id="observacao" label="Observação" erro={erro}>
      <Input
        id="observacao"
        placeholder="Ex: Canteiro de obras, ligar antes"
        {...ariaErro("observacao", erro)}
        {...form.register("observacao")}
      />
    </CampoFormulario>
  )
}
