"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { Locate, LocateFixed, Navigation } from "lucide-react";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase";
import { useAuth } from "@/components/auth-context";
import type { MarcadorMapa } from "@/components/mapa";

const Mapa = dynamic(
  () => import("@/components/mapa").then((mod) => ({ default: mod.Mapa })),
  { ssr: false, loading: () => <p className="text-muted-foreground p-4">Carregando mapa...</p> },
);

interface Posicao {
  latitude: number
  longitude: number
  precisao: number | null
}

export default function MinhaLocalizacaoPage() {
  const { user } = useAuth();
  const supabase = createClient();

  const [compartilhando, setCompartilhando] = useState(false);
  const [posicao, setPosicao] = useState<Posicao | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [watchId, setWatchId] = useState<number | null>(null);

  const marcadores: MarcadorMapa[] = posicao
    ? [
        {
          id: "eu",
          latitude: posicao.latitude,
          longitude: posicao.longitude,
          titulo: "Minha localização",
          subtitulo: posicao.precisao
            ? `Precisão: ~${Math.round(posicao.precisao)}m`
            : undefined,
          cor: "#3b82f6",
        },
      ]
    : [];

  async function enviarLocalizacao(lat: number, lng: number, precisao: number | null) {
    try {
      const { data: motorista } = await supabase
        .from("motoristas")
        .select("id")
        .eq("user_id", user?.id)
        .single();

      if (!motorista) {
        setErro("Seu usuário não está vinculado a um motorista.");
        return;
      }

      await supabase.rpc("upsert_localizacao", {
        p_motorista_id: motorista.id,
        p_latitude: lat,
        p_longitude: lng,
        p_precisao: precisao,
      });
    } catch {
      setErro("Erro ao enviar localização.");
    }
  }

  function iniciarCompartilhamento() {
    if (!navigator.geolocation) {
      setErro("Geolocalização não suportada no navegador.");
      return;
    }

    setErro(null);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const p = {
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          precisao: pos.coords.accuracy,
        };
        setPosicao(p);
        enviarLocalizacao(p.latitude, p.longitude, p.precisao);
      },
      () => setErro("Permissão de localização negada."),
      { enableHighAccuracy: true },
    );

    const id = navigator.geolocation.watchPosition(
      (pos) => {
        const p = {
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          precisao: pos.coords.accuracy,
        };
        setPosicao(p);
        enviarLocalizacao(p.latitude, p.longitude, p.precisao);
      },
      () => setErro("Erro ao rastrear localização."),
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 10000 },
    );

    setWatchId(id);
    setCompartilhando(true);
  }

  function pararCompartilhamento() {
    if (watchId !== null) {
      navigator.geolocation.clearWatch(watchId);
    }
    setWatchId(null);
    setCompartilhando(false);
    setPosicao(null);
  }

  return (
    <div className="flex h-full flex-col gap-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Minha Localização</h1>
          <p className="text-sm text-muted-foreground">
            Compartilhe sua localização em tempo real com a central.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {compartilhando ? (
            <Button
              variant="destructive"
              size="sm"
              onClick={pararCompartilhamento}
              className="gap-1.5"
            >
              <LocateFixed className="h-4 w-4" />
              Parar Compartilhamento
            </Button>
          ) : (
            <Button
              size="sm"
              onClick={iniciarCompartilhamento}
              className="gap-1.5"
            >
              <Locate className="h-4 w-4" />
              Compartilhar Localização
            </Button>
          )}
        </div>
      </div>

      {erro && (
        <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive">
          {erro}
        </div>
      )}

      <div className="relative flex-1 overflow-hidden rounded-xl border">
        <Mapa
          marcadores={marcadores}
          centro={
            posicao
              ? [posicao.latitude, posicao.longitude]
              : [-22.744, -42.859]
          }
          zoom={posicao ? 16 : 13}
        />
      </div>

      {compartilhando && posicao && (
        <div className="flex items-center gap-2 rounded-lg border bg-muted/30 px-4 py-2 text-sm text-muted-foreground">
          <Navigation className="h-4 w-4 animate-pulse text-green-500" />
          Compartilhando localização em tempo real
          {posicao.precisao && ` (precisão de ~${Math.round(posicao.precisao)}m)`}
        </div>
      )}
    </div>
  );
}
