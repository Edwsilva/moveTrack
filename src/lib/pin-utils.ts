import { createHash } from "crypto"

export function hashPin(pin: string): string {
  return createHash("sha256").update(pin).digest("hex")
}

export function normalizePhone(phone: string): string {
  return phone.replace(/\D/g, "")
}

export function phoneToAuthEmail(phone: string): string {
  const normalized = normalizePhone(phone)
  return `${normalized}@movetrack.local`
}
