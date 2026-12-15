import { Truck, DollarSign, ShieldCheck, User } from "lucide-react"
import type { PerfilUsuario, StatusUsuario } from "@/lib/types"

export const PERFIS_CONFIG: {
  value: PerfilUsuario
  label: string
  icon: React.ReactNode
  className: string
  activeClassName: string
}[] = [
  {
    value: "motorista",
    label: "Motorista",
    icon: <Truck className="h-4 w-4" />,
    className: "border-blue-200 text-blue-600 hover:bg-blue-50",
    activeClassName: "bg-blue-600 border-blue-600 text-white",
  },
  {
    value: "financas",
    label: "Finanças",
    icon: <DollarSign className="h-4 w-4" />,
    className: "border-amber-200 text-amber-600 hover:bg-amber-50",
    activeClassName: "bg-amber-500 border-amber-500 text-white",
  },
  {
    value: "admin",
    label: "Admin",
    icon: <ShieldCheck className="h-4 w-4" />,
    className: "border-violet-200 text-violet-600 hover:bg-violet-50",
    activeClassName: "bg-violet-600 border-violet-600 text-white",
  },
  {
    value: "user",
    label: "Usuário",
    icon: <User className="h-4 w-4" />,
    className: "border-slate-200 text-slate-600 hover:bg-slate-50",
    activeClassName: "bg-slate-600 border-slate-600 text-white",
  },
]

export const STATUS_CONFIG: {
  value: StatusUsuario
  label: string
  dot: string
  className: string
  activeClassName: string
}[] = [
  {
    value: "ativo",
    label: "Ativo",
    dot: "bg-emerald-500",
    className: "border-emerald-200 text-emerald-700 hover:bg-emerald-50",
    activeClassName: "bg-emerald-600 border-emerald-600 text-white",
  },
  {
    value: "inativo",
    label: "Inativo",
    dot: "bg-red-500",
    className: "border-red-200 text-red-600 hover:bg-red-50",
    activeClassName: "bg-red-600 border-red-600 text-white",
  },
]

export function gerarIniciais(nome: string): string {
  return nome
    .split(" ")
    .filter((w) => !["da", "de", "do", "das", "dos", "e"].includes(w.toLowerCase()))
    .map((n) => n.charAt(0).toUpperCase())
    .slice(0, 2)
    .join("")
}
