"use client"

import { useState, useEffect } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { toast } from "sonner"
import { UserPlus, Loader2, User, Phone, Mail, MapPin, MessageCircle, FileText, Building2, Hash } from "lucide-react"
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
import { isValidCPF, isValidCNPJ, formatCPF, formatCNPJ, formatPhone, formatCEP } from "@/lib/cpf-cnpj"
import type { Cliente } from "@/lib/types"

const schema = z.object({
  tipo_cliente: z.enum(["PF", "PJ"]),
  nome: z.string().min(2, "Nome deve ter ao menos 2 caracteres"),
  cpf: z.string().optional(),
  cnpj: z.string().optional(),
  telefone: z.string().optional(),
  whatsapp: z.string().optional(),
  email: z.string().email("Email inválido").optional().or(z.literal("")),
  email_financeiro: z.string().email("Email inválido").optional().or(z.literal("")),
  observacoes: z.string().optional(),
  cep: z.string().optional(),
  endereco: z.string().optional(),
  numero: z.string().optional(),
  complemento: z.string().optional(),
  observacoes_endereco: z.string().optional(),
  latitude: z.string().optional(),
  longitude: z.string().optional(),
}).superRefine((data, ctx) => {
  if (data.tipo_cliente === "PF" && data.cpf) {
    const cleaned = data.cpf.replace(/\D/g, "")
    if (cleaned.length > 0 && cleaned.length !== 11) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "CPF deve ter 11 dígitos", path: ["cpf"] })
    } else if (cleaned.length === 11 && !isValidCPF(data.cpf)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "CPF inválido", path: ["cpf"] })
    }
  }
  if (data.tipo_cliente === "PJ" && data.cnpj) {
    const cleaned = data.cnpj.replace(/\D/g, "")
    if (cleaned.length > 0 && cleaned.length !== 14) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "CNPJ deve ter 14 dígitos", path: ["cnpj"] })
    } else if (cleaned.length === 14 && !isValidCNPJ(data.cnpj)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "CNPJ inválido", path: ["cnpj"] })
    }
  }
})

type FormData = z.infer<typeof schema>

interface ClienteFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  cliente?: Cliente | null
  onSuccess: () => void
}

export function ClienteForm({ open, onOpenChange, cliente, onSuccess }: ClienteFormProps) {
  const [loading, setLoading] = useState(false)
  const [buscandoCep, setBuscandoCep] = useState(false)
  const isEditing = !!cliente

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { tipo_cliente: "PF" },
  })

  const tipoCliente = watch("tipo_cliente")
  const cepValue = watch("cep")

  useEffect(() => {
    if (open) {
      if (cliente) {
        reset({
          tipo_cliente: cliente.tipo_cliente || "PF",
          nome: cliente.nome,
          cpf: cliente.cpf ?? "",
          cnpj: cliente.cnpj ?? "",
          telefone: cliente.telefone ?? "",
          whatsapp: cliente.whatsapp ?? "",
          email: cliente.email ?? "",
          email_financeiro: cliente.email_financeiro ?? "",
          observacoes: cliente.observacoes ?? "",
          cep: cliente.cep ?? "",
          endereco: cliente.endereco ?? "",
          numero: cliente.numero ?? "",
          complemento: cliente.complemento ?? "",
          observacoes_endereco: cliente.observacoes_endereco ?? "",
          latitude: cliente.latitude != null ? String(cliente.latitude) : "",
          longitude: cliente.longitude != null ? String(cliente.longitude) : "",
        })
      } else {
        reset({
          tipo_cliente: "PF",
          nome: "", cpf: "", cnpj: "", telefone: "", whatsapp: "",
          email: "", email_financeiro: "", observacoes: "",
          cep: "", endereco: "", numero: "", complemento: "", observacoes_endereco: "",
          latitude: "", longitude: "",
        })
      }
    }
  }, [open, cliente, reset])

  function handleFormatCPF(e: React.ChangeEvent<HTMLInputElement>) {
    setValue("cpf", formatCPF(e.target.value), { shouldValidate: true })
  }

  function handleFormatCNPJ(e: React.ChangeEvent<HTMLInputElement>) {
    setValue("cnpj", formatCNPJ(e.target.value), { shouldValidate: true })
  }

  function handleFormatPhone(field: "telefone" | "whatsapp") {
    return (e: React.ChangeEvent<HTMLInputElement>) => {
      setValue(field, formatPhone(e.target.value), { shouldValidate: true })
    }
  }

  function handleFormatCEP(e: React.ChangeEvent<HTMLInputElement>) {
    setValue("cep", formatCEP(e.target.value), { shouldValidate: true })
  }

  async function buscaCep() {
    const cep = cepValue?.replace(/\D/g, "")
    if (!cep || cep.length !== 8) return

    setBuscandoCep(true)
    try {
      const res = await fetch(`https://cep.awesomeapi.com.br/json/${cep}`)
      const data = await res.json()

      if (data.status === 400 || data.status === 404) {
        toast.error("CEP não encontrado")
        return
      }

      setValue("endereco", `${data.address}, ${data.district} - ${data.city}/${data.state}`)
      setValue("numero", "")
      setValue("complemento", "")
      setValue("latitude", data.lat ? data.lat : "")
      setValue("longitude", data.lng ? data.lng : "")
    } catch {
      toast.error("Erro ao buscar CEP")
    } finally {
      setBuscandoCep(false)
    }
  }

  async function onSubmit(data: FormData) {
    setLoading(true)

    const body = isEditing
      ? { id: cliente.id, ...data, ativo: cliente.ativo }
      : data

    const bodyWithCoords = {
      ...body,
      latitude: data.latitude ? parseFloat(data.latitude) : null,
      longitude: data.longitude ? parseFloat(data.longitude) : null,
    }

    const response = await fetch("/api/clientes", {
      method: isEditing ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(bodyWithCoords),
    })

    const result = await response.json()
    setLoading(false)

    if (!response.ok) {
      toast.error(isEditing ? "Erro ao atualizar cliente" : "Erro ao cadastrar cliente", {
        description: result.error || result.details,
      })
      return
    }

    toast.success(isEditing ? "Cliente atualizado!" : "Cliente cadastrado!")
    reset()
    onOpenChange(false)
    onSuccess()
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-3 mb-1">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
              <UserPlus className="h-5 w-5 text-primary" />
            </div>
            <div>
              <DialogTitle className="text-lg">
                {isEditing ? "Editar Cliente" : "Novo Cliente"}
              </DialogTitle>
              <DialogDescription className="text-xs mt-0.5">
                {isEditing ? "Altere os dados do cliente" : "Você pode completar os campos não obrigatórios mais tarde"}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 pt-1">
          {/* Tipo de Cliente */}
          <div className="space-y-2">
            <label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Tipo de Cliente
            </label>
            <div className="flex gap-2">
              <Button
                type="button"
                variant={tipoCliente === "PF" ? "default" : "outline"}
                onClick={() => setValue("tipo_cliente", "PF")}
                className="flex-1"
              >
                <User className="mr-2 h-4 w-4" />
                Pessoa Física
              </Button>
              <Button
                type="button"
                variant={tipoCliente === "PJ" ? "default" : "outline"}
                onClick={() => setValue("tipo_cliente", "PJ")}
                className="flex-1"
              >
                <Building2 className="mr-2 h-4 w-4" />
                Pessoa Jurídica
              </Button>
            </div>
          </div>

          {/* Dados do Cliente */}
          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Dados do Cliente
            </p>

            {/* Nome */}
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-gray-700 flex items-center gap-1.5">
                <User className="h-3.5 w-3.5 text-muted-foreground" />
                Nome Completo <span className="text-destructive">*</span>
              </label>
              <Input
                {...register("nome")}
                placeholder={tipoCliente === "PF" ? "Nome completo do cliente" : "Razão social"}
                className={errors.nome ? "border-destructive" : ""}
              />
              {errors.nome && (
                <p className="text-xs text-destructive">{errors.nome.message}</p>
              )}
            </div>

            {/* Telefone */}
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-gray-700 flex items-center gap-1.5">
                <Phone className="h-3.5 w-3.5 text-muted-foreground" />
                Telefone Principal
              </label>
              <Input
                {...register("telefone")}
                onChange={handleFormatPhone("telefone")}
                placeholder="(00) 00000-0000"
                maxLength={15}
              />
            </div>

            {/* CPF ou CNPJ */}
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-gray-700 flex items-center gap-1.5">
                <Hash className="h-3.5 w-3.5 text-muted-foreground" />
                {tipoCliente === "PF" ? "CPF" : "CNPJ"}
              </label>
              <Input
                {...register(tipoCliente === "PF" ? "cpf" : "cnpj")}
                onChange={tipoCliente === "PF" ? handleFormatCPF : handleFormatCNPJ}
                placeholder={tipoCliente === "PF" ? "000.000.000-00" : "00.000.000/0001-00"}
                maxLength={tipoCliente === "PF" ? 14 : 18}
                className={errors.cpf || errors.cnpj ? "border-destructive" : ""}
              />
              {errors.cpf && (
                <p className="text-xs text-destructive">{errors.cpf.message}</p>
              )}
              {errors.cnpj && (
                <p className="text-xs text-destructive">{errors.cnpj.message}</p>
              )}
            </div>

            {/* Email */}
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-gray-700 flex items-center gap-1.5">
                <Mail className="h-3.5 w-3.5 text-muted-foreground" />
                Email
              </label>
              <Input
                {...register("email")}
                type="email"
                placeholder="Email do responsável"
                className={errors.email ? "border-destructive" : ""}
              />
              {errors.email && (
                <p className="text-xs text-destructive">{errors.email.message}</p>
              )}
            </div>

            {/* Email Financeiro */}
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-gray-700 flex items-center gap-1.5">
                <Mail className="h-3.5 w-3.5 text-muted-foreground" />
                Email Financeiro
              </label>
              <Input
                {...register("email_financeiro")}
                type="email"
                placeholder="Email para cobranças e notas fiscais"
                className={errors.email_financeiro ? "border-destructive" : ""}
              />
              {errors.email_financeiro && (
                <p className="text-xs text-destructive">{errors.email_financeiro.message}</p>
              )}
            </div>

            {/* WhatsApp */}
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-gray-700 flex items-center gap-1.5">
                <MessageCircle className="h-3.5 w-3.5 text-muted-foreground" />
                WhatsApp Financeiro
              </label>
              <Input
                {...register("whatsapp")}
                onChange={handleFormatPhone("whatsapp")}
                placeholder="(00) 00000-0000"
                maxLength={15}
              />
            </div>

            {/* Observações */}
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-gray-700 flex items-center gap-1.5">
                <FileText className="h-3.5 w-3.5 text-muted-foreground" />
                Observações
              </label>
              <Input
                {...register("observacoes")}
                placeholder="Algum detalhe relevante sobre o cliente"
              />
            </div>
          </div>

          {/* Endereço */}
          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Endereço Principal
            </p>
            <p className="text-xs text-muted-foreground">
              Busque por CEP para preenchimento automático
            </p>

            {/* CEP */}
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-gray-700 flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
                CEP
              </label>
              <div className="flex gap-2">
                <Input
                  {...register("cep")}
                  onChange={handleFormatCEP}
                  placeholder="00000-000"
                  maxLength={9}
                  className="flex-1"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={buscaCep}
                  disabled={buscandoCep}
                  className="shrink-0"
                >
                  {buscandoCep ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    "Buscar"
                  )}
                </Button>
              </div>
            </div>

            {/* Endereço */}
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-gray-700">
                Endereço Completo
              </label>
              <Input
                {...register("endereco")}
                placeholder="Endereço preenchido automaticamente"
              />
            </div>

            {/* Número e Complemento */}
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-gray-700">
                  Número
                </label>
                <Input
                  {...register("numero")}
                  placeholder="Nº"
                />
              </div>
              <div className="col-span-2 space-y-1.5">
                <label className="text-sm font-medium text-gray-700">
                  Complemento
                </label>
                <Input
                  {...register("complemento")}
                  placeholder="Apto, bloco, sala..."
                />
              </div>
            </div>

            {/* Observações do endereço */}
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-gray-700">
                Observações do endereço
              </label>
              <Input
                {...register("observacoes_endereco")}
                placeholder="Informações adicionais para entrega"
              />
            </div>

            {/* Latitude e Longitude */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-gray-700 flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
                  Latitude
                </label>
                <Input
                  {...register("latitude")}
                  placeholder="-23.5632188"
                  type="number"
                  step="any"
                />
                {errors.latitude && (
                  <p className="text-xs text-destructive">{errors.latitude.message}</p>
                )}
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-gray-700 flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
                  Longitude
                </label>
                <Input
                  {...register("longitude")}
                  placeholder="-46.6542596"
                  type="number"
                  step="any"
                />
                {errors.longitude && (
                  <p className="text-xs text-destructive">{errors.longitude.message}</p>
                )}
              </div>
            </div>
          </div>

          <DialogFooter className="pt-1">
            <Button
              type="button"
              variant="outline"
              onClick={() => { reset(); onOpenChange(false) }}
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
              ) : isEditing ? (
                "Salvar"
              ) : (
                "Cadastrar"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
