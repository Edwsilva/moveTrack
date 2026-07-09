"use client"

import { useState, useRef, useCallback } from "react"
import { toast } from "sonner"
import { Droplets, Phone, ArrowLeft, Loader2, Shield } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import Link from "next/link"

type Step = "phone" | "pin"

export default function PinLoginPage() {
  const [step, setStep] = useState<Step>("phone")
  const [phone, setPhone] = useState("")
  const [pin, setPin] = useState(["", "", "", ""])
  const [loading, setLoading] = useState(false)
  const pinRefs = useRef<(HTMLInputElement | null)[]>([])

  const formatPhone = useCallback((value: string) => {
    const digits = value.replace(/\D/g, "").slice(0, 11)
    if (digits.length <= 2) return digits
    if (digits.length <= 7) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`
  }, [])

  function handlePhoneChange(e: React.ChangeEvent<HTMLInputElement>) {
    setPhone(formatPhone(e.target.value))
  }

  function handlePhoneSubmit(e: React.FormEvent) {
    e.preventDefault()
    const digits = phone.replace(/\D/g, "")
    if (digits.length < 10) {
      toast.error("Digite um telefone válido")
      return
    }
    setStep("pin")
    setTimeout(() => pinRefs.current[0]?.focus(), 100)
  }

  function handlePinChange(index: number, value: string) {
    if (!/^\d*$/.test(value)) return
    const digit = value.slice(-1)
    const newPin = [...pin]
    newPin[index] = digit
    setPin(newPin)

    if (digit && index < 3) {
      pinRefs.current[index + 1]?.focus()
    }

    if (newPin.every((d) => d !== "") && newPin.join("").length === 4) {
      handleSubmitPin(newPin.join(""))
    }
  }

  function handlePinKeyDown(index: number, e: React.KeyboardEvent) {
    if (e.key === "Backspace" && !pin[index] && index > 0) {
      pinRefs.current[index - 1]?.focus()
    }
  }

  function handlePinPaste(e: React.ClipboardEvent) {
    e.preventDefault()
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 4)
    if (pasted.length === 4) {
      const newPin = pasted.split("")
      setPin(newPin)
      pinRefs.current[3]?.focus()
      handleSubmitPin(pasted)
    }
  }

  async function handleSubmitPin(pinValue: string) {
    setLoading(true)

    try {
      const response = await fetch("/api/auth/pin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: phone.replace(/\D/g, ""), pin: pinValue }),
      })

      const data = await response.json()

      if (!response.ok) {
        toast.error(data.error || "Erro ao autenticar")
        setPin(["", "", "", ""])
        pinRefs.current[0]?.focus()
        return
      }

      // Aguarda um momento para garantir que os cookies foram salvos
      await new Promise((resolve) => setTimeout(resolve, 300))

      toast.success(`Bem-vindo, ${data.user.nome}!`)
      
      // Força reload completo para garantir que a sessão seja reconhecida
      window.location.href = "/inicio"
    } catch {
      toast.error("Erro de conexão")
      setPin(["", "", "", ""])
      pinRefs.current[0]?.focus()
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-background to-muted/30 p-4">
      <div className="w-full max-w-sm">
        <div className="flex flex-col items-center mb-8">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 mb-4">
            <Droplets className="h-8 w-8 text-primary" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">moveTrack</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Acesse sua conta com PIN
          </p>
        </div>

        <div className="rounded-2xl border bg-card shadow-lg p-6">
          {step === "phone" ? (
            <form onSubmit={handlePhoneSubmit} className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                  <Phone className="h-4 w-4" />
                  Telefone
                </label>
                <Input
                  type="tel"
                  placeholder="(21) 99999-9999"
                  value={phone}
                  onChange={handlePhoneChange}
                  className="h-12 text-center text-lg tracking-wider"
                  maxLength={16}
                  autoFocus
                />
              </div>
              <Button type="submit" className="w-full h-12" size="lg">
                Continuar
              </Button>
            </form>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  onClick={() => {
                    setStep("phone")
                    setPin(["", "", "", ""])
                  }}
                  disabled={loading}
                >
                  <ArrowLeft className="h-4 w-4" />
                </Button>
                <div className="text-sm text-muted-foreground">
                  <span className="font-medium text-foreground">{phone}</span>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-muted-foreground flex items-center gap-2 justify-center">
                  <Shield className="h-4 w-4" />
                  Digite seu PIN
                </label>
                <div className="flex gap-3 justify-center">
                  {pin.map((digit, index) => (
                    <Input
                      key={index}
                      ref={(el) => { pinRefs.current[index] = el }}
                      type="password"
                      inputMode="numeric"
                      maxLength={1}
                      value={digit}
                      onChange={(e) => handlePinChange(index, e.target.value)}
                      onKeyDown={(e) => handlePinKeyDown(index, e)}
                      onPaste={index === 0 ? handlePinPaste : undefined}
                      className="h-14 w-14 text-center text-2xl font-bold"
                      disabled={loading}
                    />
                  ))}
                </div>
              </div>

              {loading && (
                <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Autenticando...
                </div>
              )}
            </div>
          )}
        </div>

        <div className="mt-6 text-center">
          <Link
            href="/auth/login"
            className="text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            Entrar com email e senha
          </Link>
        </div>
      </div>
    </div>
  )
}
