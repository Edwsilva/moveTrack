import type { ReactNode } from "react"

interface CampoFormularioProps {
  id: string
  label: string
  obrigatorio?: boolean
  erro?: string
  className?: string
  children: ReactNode
}

export function erroId(id: string): string {
  return `${id}-erro`
}

export function CampoFormulario({
  id,
  label,
  obrigatorio = false,
  erro,
  className,
  children,
}: CampoFormularioProps) {
  return (
    <div className={className}>
      <div className="space-y-1.5">
        <label htmlFor={id} className="text-sm font-medium">
          {label}
          {obrigatorio && <span className="text-destructive"> *</span>}
        </label>
        {children}
        {erro && (
          <p id={erroId(id)} role="alert" className="text-xs text-destructive">
            {erro}
          </p>
        )}
      </div>
    </div>
  )
}
