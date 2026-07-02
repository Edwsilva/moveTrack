import { Shield } from "lucide-react"

export default function AdminPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Modo Admin</h1>
      <p className="text-muted-foreground">Configurações e administração do sistema.</p>
      <div className="flex items-center justify-center rounded-xl border-2 border-dashed p-12 text-muted-foreground">
        <div className="flex flex-col items-center gap-2">
          <Shield className="h-8 w-8" />
          <span>Painel administrativo</span>
        </div>
      </div>
    </div>
  )
}
