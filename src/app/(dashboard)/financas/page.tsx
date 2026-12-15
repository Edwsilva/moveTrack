import { DollarSign } from "lucide-react"

export default function FinancasPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Finanças</h1>
      <p className="text-muted-foreground">Relatórios financeiros e métricas.</p>
      <div className="flex items-center justify-center rounded-xl border-2 border-dashed p-8 text-center text-muted-foreground sm:p-12">
        <div className="flex flex-col items-center gap-2">
          <DollarSign className="h-8 w-8" />
          <span>Nenhum relatório financeiro disponível</span>
        </div>
      </div>
    </div>
  )
}
