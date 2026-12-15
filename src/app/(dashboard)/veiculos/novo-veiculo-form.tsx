"use client"

import { useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { toast } from "sonner"
import { Truck, Loader2, Hash, Car } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog"

const schema = z.object({
  nome: z.string().min(2, "Nome deve ter ao menos 2 caracteres"),
  placa: z.string().min(7, "Placa é obrigatória").max(7, "Placa deve ter 7 caracteres"),
  modelo: z.string().optional(),
})

type FormData = z.infer<typeof schema>

interface NovoVeiculoFormProps {
  onSuccess: () => void
}

export function NovoVeiculoForm({ onSuccess }: NovoVeiculoFormProps) {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
  })

  async function onSubmit(data: FormData) {
    setLoading(true)

    const response = await fetch("/api/veiculos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        nome: data.nome,
        placa: data.placa,
        modelo: data.modelo || null,
      }),
    })

    const result = await response.json()

    setLoading(false)

    if (!response.ok) {
      toast.error("Erro ao cadastrar veículo", { description: result.error || result.details })
      return
    }

    toast.success("Veículo cadastrado com sucesso!")
    reset()
    setOpen(false)
    onSuccess()
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="icon" className="h-11 w-11 rounded-full shadow-md">
          <Truck className="h-5 w-5" />
          <span className="sr-only">Novo veículo</span>
        </Button>
      </DialogTrigger>

      <DialogContent className="max-h-[85dvh] w-[calc(100%-2rem)] max-w-md overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-3 mb-1">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
              <Truck className="h-5 w-5 text-primary" />
            </div>
            <div>
              <DialogTitle className="text-lg">Novo Veículo</DialogTitle>
              <DialogDescription className="text-xs mt-0.5">
                Preencha os dados para cadastrar um novo veículo
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5 pt-1">
          {/* Dados do veículo */}
          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Dados do veículo
            </p>

            <div className="space-y-3">
              {/* Nome */}
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-gray-700">
                  Nome / Identificação <span className="text-destructive">*</span>
                </label>
                <Input
                  {...register("nome")}
                  placeholder="Ex: Caminhão Pipa 01"
                  className={errors.nome ? "border-destructive" : ""}
                />
                {errors.nome && (
                  <p className="text-xs text-destructive">{errors.nome.message}</p>
                )}
              </div>

              {/* Placa */}
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-gray-700 flex items-center gap-1.5">
                  <Hash className="h-3.5 w-3.5 text-muted-foreground" />
                  Placa <span className="text-destructive">*</span>
                </label>
                <Input
                  {...register("placa")}
                  placeholder="ABC1D23"
                  maxLength={7}
                  className={`uppercase max-w-[180px] ${errors.placa ? "border-destructive" : ""}`}
                />
                {errors.placa && (
                  <p className="text-xs text-destructive">{errors.placa.message}</p>
                )}
                <p className="text-xs text-muted-foreground">
                  Formato: 3 letras + 4 números (ex: ABC1D23)
                </p>
              </div>

              {/* Modelo */}
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-gray-700 flex items-center gap-1.5">
                  <Car className="h-3.5 w-3.5 text-muted-foreground" />
                  Modelo
                </label>
                <Input
                  {...register("modelo")}
                  placeholder="Ex: Mercedes-Benz"
                />
              </div>
            </div>
          </div>

          <DialogFooter className="pt-1">
            <Button
              type="button"
              variant="outline"
              onClick={() => { reset(); setOpen(false) }}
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
