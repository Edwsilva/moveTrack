"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { Locate, LocateFixed, Navigation } from "lucide-react";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase";
import { useUsuario } from "@/lib/use-usuario";
import type { MarcadorMapa } from "@/components/mapa";
import type { Base } from "@/lib/types";

const Mapa = dynamic(
  () => import("@/components/mapa").then((mod) => ({ default: mod.Mapa })),
  {
    ssr: false,
    loading: () => (
      <p className="text-muted-foreground p-4">Carregando mapa...</p>
    ),
  },
);

const STORAGE_KEY = "movetrack_gps_ativo";
const BASES_REFRESH_MS = 5 * 60 * 1000;

interface Posicao {
  latitude: number;
  longitude: number;
  precisao: number | null;
}

function haversine(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const R = 6371e3;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export default function MinhaLocalizacaoPage() {
  const { usuario } = useUsuario();
  const supabase = createClient();

  const [compartilhando, setCompartilhando] = useState(false);
  const [posicao, setPosicao] = useState<Posicao | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [avisoGps, setAvisoGps] = useState<string | null>(null);
  const [veiculoId, setVeiculoId] = useState<string | null>(null);
  const [bases, setBases] = useState<Base[]>([]);

  const watchIdRef = useRef<number | null>(null);
  const geofenceStateRef = useRef<Map<string, "inside" | "outside">>(new Map());
  const basesRef = useRef<Base[]>([]);

  const enviarLocalizacao = useCallback(
    async (
      veiculo: string,
      lat: number,
      lng: number,
      precisao: number | null,
    ) => {
      if (!usuario) return;

      try {
        const { error } = await supabase.rpc("upsert_localizacao", {
          p_veiculo_id: veiculo,
          p_latitude: lat,
          p_longitude: lng,
          p_precisao: precisao,
          p_usuario_id: usuario.id,
        });

        if (error) {
          setErro("Erro ao enviar localização.");
          return;
        }

        for (const base of basesRef.current) {
          const dist = haversine(lat, lng, base.latitude, base.longitude);
          const estado = geofenceStateRef.current.get(base.id);

          if (dist < base.raio_metros && estado !== "inside") {
            await supabase.rpc("registrar_entrada_base", {
              p_veiculo_id: veiculo,
              p_base_id: base.id,
              p_usuario_id: usuario.id,
            });
            geofenceStateRef.current.set(base.id, "inside");
          } else if (dist >= base.raio_metros && estado === "inside") {
            await supabase.rpc("registrar_saida_base", {
              p_veiculo_id: veiculo,
              p_base_id: base.id,
            });
            geofenceStateRef.current.set(base.id, "outside");
          }
        }
      } catch {
        setErro("Erro ao enviar localização.");
      }
    },
    [usuario, supabase],
  );

  const carregarBases = useCallback(async () => {
    const { data } = await supabase
      .from("bases")
      .select("id, nome, latitude, longitude, raio_metros, ativa")
      .eq("ativa", true);

    if (data) {
      basesRef.current = data as Base[];
      setBases(data as Base[]);
    }
  }, [supabase]);

  const buscarVeiculoAtivo = useCallback(async () => {
    if (!usuario) return null;

    const { data } = await supabase
      .from("usuario_veiculo")
      .select("veiculo_id")
      .eq("usuario_id", usuario.id)
      .is("fim", null)
      .order("inicio", { ascending: false })
      .limit(1)
      .maybeSingle();

    return (data?.veiculo_id as string) ?? null;
  }, [usuario, supabase]);

  const iniciarCompartilhamento = useCallback(
    async (jaCompartilhando?: boolean) => {
      if (!navigator.geolocation) {
        setErro("Geolocalização não suportada no navegador.");
        return;
      }

      const isSecure = window.location.protocol === "https:";
      if (!isSecure) {
        setAvisoGps(
          "Acesso via HTTP detectado. Em dispositivos móveis, a localização GPS de alta precisão só funciona via HTTPS. " +
            "A precisão pode ser muito baixa (~2km). Use HTTPS para resultados precisos.",
        );
      } else {
        setAvisoGps(null);
      }

      const veiculo = veiculoId ?? (await buscarVeiculoAtivo());
      if (!veiculo) {
        setErro(
          "Nenhum veículo vinculado ao seu usuário. Solicite ao administrador.",
        );
        return;
      }

      if (!veiculoId) setVeiculoId(veiculo);

      setErro(null);

      const onPosicao = (pos: GeolocationPosition) => {
        const p: Posicao = {
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          precisao: pos.coords.accuracy,
        };
        setPosicao(p);
        enviarLocalizacao(veiculo, p.latitude, p.longitude, p.precisao);

        if (p.precisao && p.precisao > 500) {
          setAvisoGps(
            `Precisão GPS muito baixa (~${Math.round(p.precisao)}m). ` +
              "A localização pode estar incorreta. Verifique se o GPS está ativado e se o acesso é via HTTPS.",
          );
        } else if (!isSecure) {
          setAvisoGps(
            "Acesso via HTTP detectado. A precisão pode ser baixa. Use HTTPS para melhor precisão.",
          );
        } else {
          setAvisoGps(null);
        }
      };

      const onError = (error: GeolocationPositionError) => {
        console.error("[geolocation] Erro:", error.code, error.message);

        if (error.code === 1) {
          // PERMISSION_DENIED
          const isSecure = window.location.protocol === "https:";
          if (!isSecure) {
            setErro(
              "Acesso negado. A localização requer HTTPS em dispositivos móveis. " +
                "Acesse via HTTPS ou use o computador para testar.",
            );
          } else {
            setErro(
              "Permissão de localização negada.\n\n" +
                "Para resolver:\n" +
                "1. Toque no cadeado/ícone de segurança na barra de endereço\n" +
                "2. Em 'Localização', selecione 'Permitir'\n" +
                "3. Ou vá em Configurações do navegador > Privacidade > Localização\n" +
                "4. Remova este site da lista e adicione novamente",
            );
          }
        } else if (error.code === 2) {
          setErro("Localização indisponível. Verifique se o GPS está ativado.");
        } else if (error.code === 3) {
          setErro("Tempo esgotado ao obter localização. Tente novamente.");
        } else {
          setErro("Erro ao obter localização.");
        }
      };

      navigator.geolocation.getCurrentPosition(onPosicao, onError, {
        enableHighAccuracy: true,
        timeout: 15000,
      });

      const id = navigator.geolocation.watchPosition(onPosicao, onError, {
        enableHighAccuracy: true,
        maximumAge: 0,
        timeout: 30000,
      });

      watchIdRef.current = id;
      setCompartilhando(true);
      localStorage.setItem(STORAGE_KEY, "true");

      if (!jaCompartilhando) {
        await carregarBases();
      }
    },
    [veiculoId, buscarVeiculoAtivo, enviarLocalizacao, carregarBases],
  );

  const pararCompartilhamento = useCallback(async () => {
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
    }
    watchIdRef.current = null;
    setCompartilhando(false);
    setPosicao(null);
    setAvisoGps(null);
    localStorage.removeItem(STORAGE_KEY);
    geofenceStateRef.current.clear();

    // Remove a localização do banco quando para de compartilhar
    if (usuario) {
      await supabase
        .from("localizacoes")
        .delete()
        .eq("usuario_id", usuario.id);
    }
  }, [usuario, supabase]);

  useEffect(() => {
    let mounted = true;

    async function init() {
      if (localStorage.getItem(STORAGE_KEY) === "true" && mounted) {
        await iniciarCompartilhamento(true);
        await carregarBases();
      }
    }

    init();
    return () => {
      mounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!compartilhando) return;

    const interval = setInterval(() => {
      carregarBases();
    }, BASES_REFRESH_MS);

    return () => clearInterval(interval);
  }, [compartilhando, carregarBases]);

  useEffect(() => {
    return () => {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, []);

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
        ...bases.map((b) => ({
          id: `base-${b.id}`,
          latitude: b.latitude,
          longitude: b.longitude,
          titulo: b.nome,
          subtitulo: `Raio: ${b.raio_metros}m`,
          cor: "#22c55e",
        })),
      ]
    : bases.map((b) => ({
        id: `base-${b.id}`,
        latitude: b.latitude,
        longitude: b.longitude,
        titulo: b.nome,
        subtitulo: `Raio: ${b.raio_metros}m`,
        cor: "#22c55e",
      }));

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Minha Localização</h1>
          <p className="text-sm text-muted-foreground">
            Compartilhe sua localização em tempo real com a central.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {compartilhando ? (
            <Button
              size="sm"
              onClick={pararCompartilhamento}
              className="h-10 gap-1.5 sm:h-8"
            >
              <LocateFixed className="h-4 w-4" />
              Parar Compartilhamento
            </Button>
          ) : (
            <Button
              size="sm"
              onClick={() => iniciarCompartilhamento()}
              className="h-10 gap-1.5 sm:h-8"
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

      {avisoGps && !erro && (
        <div className="rounded-lg border border-yellow-500/50 bg-yellow-500/10 p-3 text-sm text-yellow-600 dark:text-yellow-400">
          {avisoGps}
        </div>
      )}

      <div className="relative isolate min-h-[45vh] flex-1 overflow-hidden rounded-xl border">
        <Mapa
          marcadores={marcadores}
          centro={
            posicao ? [posicao.latitude, posicao.longitude] : [-22.744, -42.859]
          }
          zoom={posicao ? 16 : 13}
        />
      </div>

      {compartilhando && posicao && (
        <div className="flex flex-col gap-1 rounded-lg border bg-muted/30 px-4 py-2 text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <Navigation className="h-4 w-4 animate-pulse text-green-500" />
            Compartilhando localização em tempo real
            {posicao.precisao &&
              ` (precisão de ~${Math.round(posicao.precisao)}m)`}
          </div>
          <div className="text-xs font-mono">
            Lat: {posicao.latitude.toFixed(8)} | Lng: {posicao.longitude.toFixed(8)}
          </div>
        </div>
      )}
    </div>
  );
}
