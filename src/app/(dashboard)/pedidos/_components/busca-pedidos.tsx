"use client"

import { Search, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

interface BuscaPedidosProps {
  valor: string
  onChange: (valor: string) => void
}

export function BuscaPedidos({ valor, onChange }: BuscaPedidosProps) {
  return (
    <div className="relative w-full sm:w-52">
      <Search
        className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
        aria-hidden="true"
      />
      <Input
        type="search"
        role="searchbox"
        aria-label="Buscar pedidos por número, cliente, endereço ou motorista"
        placeholder="Buscar pedidos..."
        value={valor}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => e.key === "Escape" && onChange("")}
        className="h-8 pl-8 pr-8 text-sm [&::-webkit-search-cancel-button]:hidden"
      />
      {valor && (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={() => onChange("")}
          aria-label="Limpar busca"
          className="absolute right-0.5 top-1/2 h-7 w-7 -translate-y-1/2"
        >
          <X className="h-3.5 w-3.5" />
        </Button>
      )}
    </div>
  )
}
