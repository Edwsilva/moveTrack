"use client";

import { MoreHorizontal, Map } from "lucide-react";
import { ptBR } from "date-fns/locale";
import { cn } from "@/lib/utils";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";

interface DiaNav {
  label: string;
  data: string;
  abrev: string;
  total: number;
  isHoje: boolean;
}

interface NavDatasProps {
  dias: DiaNav[];
  dataSelecionada: string;
  onSelect: (data: string) => void;
}

function toLocalDateStr(date: Date): string {
  return date.toISOString().split("T")[0];
}

function parseDateStr(str: string): Date {
  return new Date(str + "T12:00:00");
}

export function NavDatas({ dias, dataSelecionada, onSelect }: NavDatasProps) {
  function handleCalendarSelect(date: Date | undefined) {
    if (!date) return;
    onSelect(toLocalDateStr(date));
  }

  function handleMapsClick() {
    window.open("https://www.openstreetmap.org", "_blank", "noopener,noreferrer");
  }

  return (
    <div className="flex items-center gap-1 overflow-x-auto py-1.5">
      {/* Dias fixos */}
      {dias.map((dia) => (
        <button
          key={dia.data}
          onClick={() => onSelect(dia.data)}
          className={cn(
            "relative flex min-w-[56px] flex-col items-center rounded-lg px-3 py-2 text-center transition-colors",
            dia.data === dataSelecionada && dia.isHoje
              ? "bg-foreground text-background"
              : dia.data === dataSelecionada
                ? "bg-muted text-foreground"
                : "text-muted-foreground hover:bg-muted/50",
          )}
        >
          {dia.total > 0 && (
            <span
              className={cn(
                "absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold text-white",
                dia.isHoje && dia.data === dataSelecionada
                  ? "bg-primary"
                  : "bg-primary/80",
              )}
            >
              {dia.total}
            </span>
          )}
          <span className="text-xs font-medium">{dia.abrev}</span>
          {dia.isHoje && (
            <span className="text-[10px] font-bold">
              {parseDateStr(dia.data).getDate().toString().padStart(2, "0")}
            </span>
          )}
        </button>
      ))}

      {/* ... abre calendário */}
      <Popover>
        <PopoverTrigger asChild>
          <button
            className="flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted/50"
            aria-label="Escolher data no calendário"
          >
            <MoreHorizontal className="h-4 w-4" />
          </button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <Calendar
            mode="single"
            selected={parseDateStr(dataSelecionada)}
            onSelect={handleCalendarSelect}
            locale={ptBR}
          />
        </PopoverContent>
      </Popover>

      {/* Ícone Google Maps */}
      <button
        onClick={handleMapsClick}
        className="flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted/50"
        aria-label="Abrir Google Maps"
      >
        <Map className="h-4 w-4" />
      </button>
    </div>
  );
}

export type { DiaNav };
