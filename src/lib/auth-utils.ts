export function normalizePhone(phone: string): string {
  return phone.replace(/\D/g, "")
}

export function formatPhone(value: string): string {
  const digits = normalizePhone(value).slice(0, 11)

  if (digits.length <= 2) return digits
  if (digits.length <= 7) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`

  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`
}
