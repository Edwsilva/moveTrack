import { Users } from "lucide-react"

export default function ClientesPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Clientes</h1>
      <p className="text-muted-foreground">Gerencie seus clientes.</p>
      <div className="flex items-center justify-center rounded-xl border-2 border-dashed p-12 text-muted-foreground">
        <div className="flex flex-col items-center gap-2">
          <Users className="h-8 w-8" />
          <span>Nenhum cliente cadastrado</span>
        </div>
      </div>
    </div>
  )
}
