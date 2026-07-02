import { Package } from "lucide-react"

export default function PedidosPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Pedidos</h1>
      <p className="text-muted-foreground">Gerencie os pedidos de entrega de água.</p>
      <div className="flex items-center justify-center rounded-xl border-2 border-dashed p-12 text-muted-foreground">
        <div className="flex flex-col items-center gap-2">
          <Package className="h-8 w-8" />
          <span>Nenhum pedido encontrado</span>
        </div>
      </div>
    </div>
  )
}
