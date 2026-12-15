export function normalizePhone(phone: string): string {
  return phone.replace(/\D/g, "")
}

export function formatPhone(value: string): string {
  const digits = normalizePhone(value).slice(0, 11)

  if (digits.length <= 2) return digits
  if (digits.length <= 7) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`

  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`
}

const ALFABETO_SENHA = "ABCDEFGHJKMNPQRSTUVWXYZ23456789abcdefghijkmnopqrstuvwxyz"
const LIMITE_SENHA = Math.floor(256 / ALFABETO_SENHA.length) * ALFABETO_SENHA.length

export function gerarSenhaTemporaria(tamanho = 10): string {
  let senha = ""

  while (senha.length < tamanho) {
    const bytes = new Uint8Array(tamanho - senha.length)
    crypto.getRandomValues(bytes)

    for (const byte of bytes) {
      if (byte >= LIMITE_SENHA) continue

      senha += ALFABETO_SENHA[byte % ALFABETO_SENHA.length]
      if (senha.length === tamanho) break
    }
  }

  return senha
}
