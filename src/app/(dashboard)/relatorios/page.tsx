import { BarChart3 } from "lucide-react"

export default function RelatoriosPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Relatórios</h1>
      <p className="text-muted-foreground">Visualize relatórios e métricas.</p>
      <div className="flex items-center justify-center rounded-xl border-2 border-dashed p-8 text-center text-muted-foreground sm:p-12">
        <div className="flex flex-col items-center gap-2">
          <BarChart3 className="h-8 w-8" />
          <span>Nenhum relatório disponível</span>
        </div>
      </div>
    </div>
  )
}
