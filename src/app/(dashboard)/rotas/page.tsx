import { Route } from "lucide-react"

export default function RotasPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Rotas</h1>
      <p className="text-muted-foreground">Planeje e acompanhe as rotas de entrega.</p>
      <div className="flex items-center justify-center rounded-xl border-2 border-dashed p-8 text-center text-muted-foreground sm:p-12">
        <div className="flex flex-col items-center gap-2">
          <Route className="h-8 w-8" />
          <span>Nenhuma rota cadastrada</span>
        </div>
      </div>
    </div>
  )
}
