import { Droplets, Package, Truck, Users } from "lucide-react"

const stats = [
  { label: "Pedidos Hoje", value: "12", icon: Package },
  { label: "Veículos em Rota", value: "5", icon: Truck },
  { label: "Clientes Ativos", value: "48", icon: Users },
  { label: "Entregas Hoje", value: "1.200L", icon: Droplets },
]

export default function DashboardPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground">
          Resumo das operações de hoje
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon
          return (
            <div
              key={stat.label}
              className="rounded-xl border bg-card p-4 text-card-foreground shadow-sm"
            >
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-primary/10 p-2">
                  <Icon className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">{stat.label}</p>
                  <p className="text-2xl font-bold">{stat.value}</p>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
