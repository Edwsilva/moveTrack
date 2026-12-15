"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { createClient } from "@/lib/supabase";
import { useUsuario } from "@/lib/use-usuario";
import type { Usuario, Localizacao } from "@/lib/types";
import type { MarcadorMapa } from "@/components/mapa";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";

const Mapa = dynamic(
  () => import("@/components/mapa").then((mod) => ({ default: mod.Mapa })),
  {
    ssr: false,
    loading: () => (
      <p className="text-muted-foreground p-4">Carregando mapa...</p>
    ),
  },
);

interface MotoristaComLocalizacao extends Usuario {
  localizacao: Localizacao | null;
}

function isOnline(localizacao: Localizacao | null): boolean {
  if (!localizacao) return false;
  // Considera online se atualizado nos últimos 5 minutos
  return new Date(localizacao.updated_at).getTime() > Date.now() - 5 * 60 * 1000;
}

export default function RastreioPage() {
  const supabase = createClient();
  const { usuario } = useUsuario();
  const [motoristas, setMotoristas] = useState<MotoristaComLocalizacao[]>([]);
  const [agora, setAgora] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setAgora(Date.now()), 30000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!usuario?.perfis?.includes("admin")) return;

    function fetchMotoristas() {
      supabase
        .from("usuarios")
        .select("*")
        .contains("perfis", ["motorista"])
        .then(async ({ data: motoristas }) => {
          if (!motoristas) return;

          const { data: localizacoes } = await supabase
            .from("localizacoes")
            .select("*");

          const locMap = new Map(
            (localizacoes ?? []).map((l) => [l.usuario_id, l]),
          );

          setMotoristas(
            motoristas.map((m) => ({
              ...m,
              localizacao: locMap.get(m.id) ?? null,
            })) as unknown as MotoristaComLocalizacao[],
          );
        });
    }

    fetchMotoristas();

    const canal = supabase
      .channel("localizacoes-rt")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "localizacoes" },
        () => fetchMotoristas(),
      )
      .subscribe();

    return () => {
      supabase.removeChannel(canal);
    };
  }, [supabase, usuario]);

  function tempoRelativo(iso: string): string {
    const diff = agora - new Date(iso).getTime();
    const min = Math.floor(diff / 60000);
    if (min < 1) return "agora";
    if (min < 60) return `há ${min} min`;
    const h = Math.floor(min / 60);
    return `há ${h}h${min % 60 > 0 ? `${min % 60}min` : ""}`;
  }

  const marcadores: MarcadorMapa[] = motoristas
    .filter(
      (m) =>
        m.localizacao &&
        typeof m.localizacao.latitude === "number" &&
        typeof m.localizacao.longitude === "number" &&
        // Só mostra localizações atualizadas nos últimos 5 minutos
        new Date(m.localizacao.updated_at).getTime() > Date.now() - 5 * 60 * 1000,
    )
    .map((m) => ({
      id: m.id,
      latitude: m.localizacao!.latitude,
      longitude: m.localizacao!.longitude,
      titulo: m.nome,
      subtitulo: `Atualizado ${tempoRelativo(m.localizacao!.updated_at)}`,
      cor: m.cor,
    }));

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-bold">Rastreio</h1>
        <p className="text-sm text-muted-foreground">
          Acompanhe a localização dos motoristas em tempo real.
        </p>
      </div>

      <div className="flex flex-1 flex-col gap-4 xl:flex-row">
        <div className="relative isolate min-h-[45vh] flex-1 overflow-hidden rounded-xl border xl:min-h-[520px]">
          <Mapa marcadores={marcadores} />
        </div>

        <div className="w-full shrink-0 xl:w-64">
          <ScrollArea className="h-[40vh] rounded-xl border xl:h-full">
            <div className="p-3">
              <h3 className="mb-2 px-1 text-xs font-semibold uppercase text-muted-foreground">
                Motoristas ({motoristas.length})
              </h3>
              <div className="flex flex-col gap-1">
                {motoristas.map((m) => {
                  const online = isOnline(m.localizacao);
                  return (
                    <div
                      key={m.id}
                      className={cn(
                        "flex items-center gap-3 rounded-lg px-3 py-2 transition-colors",
                        online ? "hover:bg-muted/50" : "opacity-50",
                      )}
                    >
                      <Avatar className="h-8 w-8">
                        <AvatarFallback
                          style={{ backgroundColor: m.cor }}
                          className="text-xs text-white"
                        >
                          {m.iniciais}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{m.nome}</p>
                        <p className="truncate text-xs text-muted-foreground">
                          {m.localizacao
                            ? tempoRelativo(m.localizacao.updated_at)
                            : "Offline"}
                        </p>
                      </div>
                      <span
                        className={cn(
                          "h-2 w-2 shrink-0 rounded-full",
                          online
                            ? "bg-green-500"
                            : "bg-muted-foreground/30",
                        )}
                      />
                    </div>
                  );
                })}

                {motoristas.length === 0 && (
                  <p className="p-4 text-center text-sm text-muted-foreground">
                    Nenhum motorista cadastrado.
                  </p>
                )}
              </div>
            </div>
          </ScrollArea>
        </div>
      </div>
    </div>
  );
}
