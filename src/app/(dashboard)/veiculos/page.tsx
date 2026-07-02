import { Truck } from "lucide-react"

export default function VeiculosPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Veículos</h1>
      <p className="text-muted-foreground">Gerencie os caminhões pipa da frota.</p>
      <div className="flex items-center justify-center rounded-xl border-2 border-dashed p-12 text-muted-foreground">
        <div className="flex flex-col items-center gap-2">
          <Truck className="h-8 w-8" />
          <span>Nenhum veículo cadastrado</span>
        </div>
      </div>
    </div>
  )
}
