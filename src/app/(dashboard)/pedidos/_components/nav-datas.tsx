"use client";

import { MoreHorizontal, Map } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { cn } from "@/lib/utils";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";

import type { DiaNavegacao } from "../_domain/datas";

interface NavDatasProps {
  dias: DiaNavegacao[];
  dataSelecionada: string;
  onSelect: (data: string) => void;
}

function toLocalDateStr(date: Date): string {
  return format(date, "yyyy-MM-dd");
}

function parseDateStr(str: string): Date {
  return new Date(str + "T12:00:00");
}

function diaDoMes(dataISO: string): string {
  return dataISO.slice(8, 10);
}

export function NavDatas({ dias, dataSelecionada, onSelect }: NavDatasProps) {
  function handleCalendarSelect(date: Date | undefined) {
    if (!date) return;
    onSelect(toLocalDateStr(date));
  }

  function handleMapsClick() {
    window.open(
      "https://www.openstreetmap.org",
      "_blank",
      "noopener,noreferrer",
    );
  }

  return (
    <div className="flex items-center gap-1.5 overflow-x-auto px-1.5 pb-2 pt-3">
      {/* Dias fixos */}
      {dias.map((dia) => {
        const selecionado = dia.data === dataSelecionada;
        const diaMes = diaDoMes(dia.data);

        return (
          <button
            key={dia.data}
            type="button"
            onClick={() => onSelect(dia.data)}
            aria-pressed={selecionado}
            aria-label={`${dia.abrev}, dia ${diaMes}${
              dia.total > 0 ? `, ${dia.total} pedidos` : ""
            }`}
            className={cn(
              "relative flex min-w-[60px] shrink-0 flex-col items-center justify-center gap-1 rounded-xl px-3 py-2 text-center transition-colors",
              selecionado
                ? "bg-foreground text-background shadow-sm"
                : "bg-muted/60 text-muted-foreground hover:bg-muted",
            )}
          >
            {dia.total > 0 && (
              <span className="absolute -right-1 -top-2 flex h-5 min-w-5 items-center justify-center rounded-sm bg-destructive px-1 text-[10px] font-bold leading-none text-destructive-foreground shadow-sm">
                {dia.total}
              </span>
            )}
            <span
              className={cn(
                "text-lg font-bold leading-none",
                !selecionado && "text-foreground",
              )}
            >
              {diaMes}
            </span>
            <span className="text-[10px] font-medium uppercase leading-none tracking-wide">
              {dia.abrev}
            </span>
          </button>
        );
      })}

      {/* ... abre calendário */}
      <Popover>
        <PopoverTrigger asChild>
          <button
            className="flex h-10 w-10 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted/50 sm:h-9 sm:w-9"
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
        className="flex h-10 w-10 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted/50 sm:h-9 sm:w-9"
        aria-label="Abrir Google Maps"
      >
        <Map className="h-4 w-4" />
      </button>
    </div>
  );
}
