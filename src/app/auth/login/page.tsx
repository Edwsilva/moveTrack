"use client"

import { useEffect, useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { Droplets, Loader2, Mail, Phone } from "lucide-react"
import { toast } from "sonner"
import { createClient } from "@/lib/supabase"
import { normalizePhone } from "@/lib/auth-utils"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

const schema = z
  .object({
    metodo: z.enum(["email", "telefone"] as const),
    identificador: z.string().min(1, "Informe seu e-mail ou telefone"),
    password: z.string().min(1, "Informe sua senha"),
  })
  .superRefine((data, ctx) => {
    if (
      data.metodo === "email" &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.identificador.trim())
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["identificador"],
        message: "Informe um e-mail válido",
      })
    }

    if (
      data.metodo === "telefone" &&
      normalizePhone(data.identificador).length < 10
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["identificador"],
        message: "Informe um telefone válido",
      })
    }
  })

type FormData = z.infer<typeof schema>

function mensagemLogin(mensagem: string): string {
  if (mensagem.includes("Invalid login credentials")) {
    return "E-mail ou senha inválidos"
  }

  return mensagem
}

export default function LoginPage() {
  const [loading, setLoading] = useState(false)
  const router = useRouter()
  const supabase = createClient()

  useEffect(() => {
    const motivo = new URLSearchParams(window.location.search).get("motivo")

    if (motivo === "inativo") {
      toast.error("Sua conta está inativa", {
        description: "Fale com um administrador para reativar o acesso.",
      })
    }
  }, [])

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    clearErrors,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      metodo: "email",
      identificador: "",
      password: "",
    },
  })

  const metodo = watch("metodo")

  function selecionarMetodo(novoMetodo: FormData["metodo"]) {
    setValue("metodo", novoMetodo)
    setValue("identificador", "")
    clearErrors("identificador")
  }

  async function onSubmit(data: FormData) {
    setLoading(true)

    if (data.metodo === "email") {
      const { error } = await supabase.auth.signInWithPassword({
        email: data.identificador.trim(),
        password: data.password,
      })

      if (error) {
        toast.error(mensagemLogin(error.message))
        setLoading(false)
        return
      }

      router.push("/")
      router.refresh()
      return
    }

    try {
      const response = await fetch("/api/auth/telefone", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          telefone: normalizePhone(data.identificador),
          password: data.password,
        }),
      })

      const result = await response.json()

      if (!response.ok) {
        toast.error(result.error || "Telefone ou senha inválidos")
        setLoading(false)
        return
      }

      toast.success(`Bem-vindo, ${result.user.nome}!`)
      window.location.href = "/"
    } catch {
      toast.error("Erro de conexão")
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-sm space-y-6">
        <div className="flex flex-col items-center gap-2 text-center">
          <div className="rounded-full bg-primary/10 p-3">
            <Droplets className="h-8 w-8 text-primary" />
          </div>
          <h1 className="text-2xl font-bold">moveTrack</h1>
          <p className="text-sm text-muted-foreground">
            Faça login para continuar
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => selecionarMetodo("email")}
            aria-pressed={metodo === "email"}
            className={`inline-flex items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-sm font-medium transition-all ${
              metodo === "email"
                ? "border-primary bg-primary text-primary-foreground"
                : "border-input text-muted-foreground hover:bg-accent hover:text-accent-foreground"
            }`}
          >
            <Mail className="h-4 w-4" />
            E-mail
          </button>
          <button
            type="button"
            onClick={() => selecionarMetodo("telefone")}
            aria-pressed={metodo === "telefone"}
            className={`inline-flex items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-sm font-medium transition-all ${
              metodo === "telefone"
                ? "border-primary bg-primary text-primary-foreground"
                : "border-input text-muted-foreground hover:bg-accent hover:text-accent-foreground"
            }`}
          >
            <Phone className="h-4 w-4" />
            Telefone
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium" htmlFor="identificador">
              {metodo === "email" ? "E-mail" : "Telefone"}
            </label>
            <Input
              id="identificador"
              type={metodo === "email" ? "email" : "tel"}
              placeholder={
                metodo === "email" ? "seu@email.com" : "(21) 99999-9999"
              }
              autoComplete={metodo === "email" ? "email" : "tel"}
              className={errors.identificador ? "border-destructive" : ""}
              {...register("identificador")}
            />
            {errors.identificador && (
              <p className="text-xs text-destructive">
                {errors.identificador.message}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium" htmlFor="password">
                Senha
              </label>
              <Link
                href="/auth/forgot-password"
                className="text-xs text-muted-foreground hover:text-primary transition-colors"
              >
                Esqueceu a senha?
              </Link>
            </div>
            <Input
              id="password"
              type="password"
              placeholder="••••••••"
              autoComplete="current-password"
              className={errors.password ? "border-destructive" : ""}
              {...register("password")}
            />
            {errors.password && (
              <p className="text-xs text-destructive">{errors.password.message}</p>
            )}
          </div>

          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? (
              <span className="inline-flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                Entrando...
              </span>
            ) : (
              "Entrar"
            )}
          </Button>
        </form>
      </div>
    </div>
  )
}
