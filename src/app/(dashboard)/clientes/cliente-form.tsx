"use client"

import { useState, useEffect, useMemo, useCallback } from "react"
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
import { useCepSearch } from "@/hooks/useCepSearch"
import { useDebounce } from "@/hooks/useDebounce"

// SCHEMA COM VALIDAÇÕES MELHORADAS
const schema = z.object({
  tipo_cliente: z.enum(["PF", "PJ"]),
  nome: z.string()
    .min(2, "Nome deve ter ao menos 2 caracteres")
    .max(100, "Nome muito longo"),
  cpf: z.string().optional(),
  cnpj: z.string().optional(),
  telefone: z.string().optional(),
  whatsapp: z.string().optional(),
  email: z.string()
    .email("Email inválido")
    .optional()
    .or(z.literal(""))
    .transform(val => val || undefined),
  email_financeiro: z.string()
    .email("Email inválido")
    .optional()
    .or(z.literal(""))
    .transform(val => val || undefined),
  observacoes: z.string()
    .max(500, "Observações muito longas (máx. 500 caracteres)")
    .optional(),
  cep: z.string().optional(),
  endereco: z.string()
    .max(200, "Endereço muito longo")
    .optional(),
  numero: z.string().optional(),
  complemento: z.string().optional(),
  observacoes_endereco: z.string()
    .max(200, "Observações muito longas")
    .optional(),
  latitude: z.string().optional(),
  longitude: z.string().optional(),
}).superRefine((data, ctx) => {
  // Validação PF
  if (data.tipo_cliente === "PF") {
    if (!data.cpf) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "CPF é obrigatório para Pessoa Física",
        path: ["cpf"]
      })
      return
    }
    const cleaned = data.cpf.replace(/\D/g, "")
    if (cleaned.length !== 11) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "CPF deve ter 11 dígitos",
        path: ["cpf"]
      })
    } else if (!isValidCPF(data.cpf)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "CPF inválido",
        path: ["cpf"]
      })
    }
  }

  // Validação PJ
  if (data.tipo_cliente === "PJ") {
    if (!data.cnpj) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "CNPJ é obrigatório para Pessoa Jurídica",
        path: ["cnpj"]
      })
      return
    }
    const cleaned = data.cnpj.replace(/\D/g, "")
    if (cleaned.length !== 14) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "CNPJ deve ter 14 dígitos",
        path: ["cnpj"]
      })
    } else if (!isValidCNPJ(data.cnpj)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "CNPJ inválido",
        path: ["cnpj"]
      })
    }
  }

  // Telefone obrigatório para ambos
  if (!data.telefone || data.telefone.replace(/\D/g, "").length < 10) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Telefone é obrigatório (mín. 10 dígitos)",
      path: ["telefone"]
    })
  }

  // CEP obrigatório para ambos
  if (!data.cep || data.cep.replace(/\D/g, "").length !== 8) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "CEP é obrigatório (8 dígitos)",
      path: ["cep"]
    })
  }
})

type FormInput = z.input<typeof schema>
type FormData = z.output<typeof schema>

interface ClienteFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  cliente?: Cliente | null
  onSuccess: () => void
}

// CONSTANTES
const DEFAULT_VALUES: FormInput = {
  tipo_cliente: "PF",
  nome: "",
  cpf: "",
  cnpj: "",
  telefone: "",
  whatsapp: "",
  email: "",
  email_financeiro: "",
  observacoes: "",
  cep: "",
  endereco: "",
  numero: "",
  complemento: "",
  observacoes_endereco: "",
  latitude: "",
  longitude: "",
}

export function ClienteForm({ open, onOpenChange, cliente, onSuccess }: ClienteFormProps) {
  const [loading, setLoading] = useState(false)
  const { buscarCep } = useCepSearch()
  const isEditing = !!cliente

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    trigger,
    formState: { errors, isDirty, isValid },
  } = useForm<FormInput, any, FormData>({
    resolver: zodResolver(schema),
    defaultValues: DEFAULT_VALUES,
    mode: "onChange", // Valida em tempo real
  })

  const tipoCliente = watch("tipo_cliente")
  const cepValue = watch("cep")
  const debouncedCepValue = useDebounce(cepValue, 500)

  // Memoizado para evitar recriação
  const isPF = tipoCliente === "PF"

  // Reset do formulário quando abre/fecha
  useEffect(() => {
    if (open) {
      if (cliente) {
        const formData: FormInput = {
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
        }
        reset(formData)
      } else {
        reset(DEFAULT_VALUES)
      }
    }
  }, [open, cliente, reset])

  useEffect(() => {
    const cep = debouncedCepValue?.replace(/\D/g, "")
    if (!cep || cep.length !== 8) return

    ;(async () => {
      const data = await buscarCep(cep)
      if (data) {
        setValue("endereco", data.endereco, { shouldValidate: true })
        setValue("numero", data.numero)
        setValue("complemento", data.complemento)
        setValue("latitude", data.latitude)
        setValue("longitude", data.longitude)
      }
    })()
  }, [debouncedCepValue, buscarCep, setValue])

  const handleFormatField = useCallback((
    field: "cpf" | "cnpj" | "telefone" | "whatsapp" | "cep",
    formatter: (value: string) => string
  ) => {
    return (e: React.ChangeEvent<HTMLInputElement>) => {
      const formatted = formatter(e.target.value)
      setValue(field, formatted, { shouldValidate: true })
    }
  }, [setValue])

  const onSubmit = useCallback(async (data: FormData) => {
    setLoading(true)

    try {
      const body = isEditing
        ? { id: cliente!.id, ...data, ativo: cliente!.ativo }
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

      if (!response.ok) {
        throw new Error(result.error || result.details || "Erro desconhecido")
      }

      toast.success(isEditing ? "Cliente atualizado com sucesso!" : "Cliente cadastrado com sucesso!")
      reset()
      onOpenChange(false)
      onSuccess()
    } catch (error) {
      toast.error(
        isEditing ? "Erro ao atualizar cliente" : "Erro ao cadastrar cliente",
        { description: error instanceof Error ? error.message : "Tente novamente" }
      )
    } finally {
      setLoading(false)
    }
  }, [isEditing, cliente, reset, onOpenChange, onSuccess])

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85dvh] w-[calc(100%-2rem)] max-w-2xl overflow-y-auto">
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
                {isEditing 
                  ? "Altere os dados do cliente" 
                  : "Preencha os campos obrigatórios (*) para cadastrar"}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 pt-1">
          {/* Tipo de Cliente */}
          <div className="space-y-2">
            <label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Tipo de Cliente <span className="text-destructive">*</span>
            </label>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <Button
                type="button"
                variant={isPF ? "default" : "outline"}
                onClick={() => {
                  setValue("tipo_cliente", "PF")
                  setValue("cnpj", "")
                  trigger(["cpf", "cnpj"])
                }}
                className="flex-1"
              >
                <User className="mr-2 h-4 w-4" />
                Pessoa Física
              </Button>
              <Button
                type="button"
                variant={!isPF ? "default" : "outline"}
                onClick={() => {
                  setValue("tipo_cliente", "PJ")
                  setValue("cpf", "")
                  trigger(["cpf", "cnpj"])
                }}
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
                placeholder={isPF ? "Nome completo do cliente" : "Razão social"}
                className={errors.nome ? "border-destructive" : ""}
                aria-invalid={!!errors.nome}
              />
              {errors.nome && (
                <p className="text-xs text-destructive" role="alert">
                  {errors.nome.message}
                </p>
              )}
            </div>

            {/* Telefone */}
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-gray-700 flex items-center gap-1.5">
                <Phone className="h-3.5 w-3.5 text-muted-foreground" />
                Telefone Principal <span className="text-destructive">*</span>
              </label>
              <Input
                {...register("telefone")}
                onChange={handleFormatField("telefone", formatPhone)}
                placeholder="(00) 00000-0000"
                maxLength={15}
                className={errors.telefone ? "border-destructive" : ""}
                aria-invalid={!!errors.telefone}
              />
              {errors.telefone && (
                <p className="text-xs text-destructive" role="alert">
                  {errors.telefone.message}
                </p>
              )}
            </div>

            {/* CPF ou CNPJ */}
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-gray-700 flex items-center gap-1.5">
                <Hash className="h-3.5 w-3.5 text-muted-foreground" />
                {isPF ? "CPF" : "CNPJ"} <span className="text-destructive">*</span>
              </label>
              <Input
                {...register(isPF ? "cpf" : "cnpj")}
                onChange={handleFormatField(
                  isPF ? "cpf" : "cnpj",
                  isPF ? formatCPF : formatCNPJ
                )}
                placeholder={isPF ? "000.000.000-00" : "00.000.000/0001-00"}
                maxLength={isPF ? 14 : 18}
                className={errors.cpf || errors.cnpj ? "border-destructive" : ""}
                aria-invalid={!!(errors.cpf || errors.cnpj)}
              />
              {errors.cpf && (
                <p className="text-xs text-destructive" role="alert">
                  {errors.cpf.message}
                </p>
              )}
              {errors.cnpj && (
                <p className="text-xs text-destructive" role="alert">
                  {errors.cnpj.message}
                </p>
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
                aria-invalid={!!errors.email}
              />
              {errors.email && (
                <p className="text-xs text-destructive" role="alert">
                  {errors.email.message}
                </p>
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
                aria-invalid={!!errors.email_financeiro}
              />
              {errors.email_financeiro && (
                <p className="text-xs text-destructive" role="alert">
                  {errors.email_financeiro.message}
                </p>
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
                onChange={handleFormatField("whatsapp", formatPhone)}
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
              Digite o CEP para preenchimento automático
            </p>

            {/* CEP */}
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-gray-700 flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
                CEP <span className="text-destructive">*</span>
              </label>
              <Input
                {...register("cep")}
                onChange={handleFormatField("cep", formatCEP)}
                placeholder="00000-000"
                maxLength={9}
                className={errors.cep ? "border-destructive" : ""}
                aria-invalid={!!errors.cep}
              />
              {errors.cep && (
                <p className="text-xs text-destructive" role="alert">
                  {errors.cep.message}
                </p>
              )}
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
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-gray-700">
                  Número
                </label>
                <Input
                  {...register("numero")}
                  placeholder="Nº"
                />
              </div>
              <div className="sm:col-span-2 space-y-1.5">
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
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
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
              </div>
            </div>
          </div>

          <DialogFooter className="pt-1">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                reset()
                onOpenChange(false)
              }}
              disabled={loading}
            >
              Cancelar
            </Button>
            <Button 
              type="submit" 
              disabled={loading || !isDirty || !isValid}
              className="min-w-[100px]"
            >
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