"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

export interface MarcadorMapa {
  id: string
  latitude: number
  longitude: number
  titulo: string
  subtitulo?: string
  cor?: string
}

interface MapaProps {
  marcadores?: MarcadorMapa[]
  centro?: [number, number]
  zoom?: number
  altura?: string
  alturaMinima?: number
}

interface MarcadorGoogle {
  marker: google.maps.Marker
  conteudo: string
}

interface GoogleWindow extends Window {
  google?: {
    maps: typeof google.maps
  }
}

const CHAVE_MAPS = process.env.NEXT_PUBLIC_GOOGLE_MAPS_DEMO_API_KEY;

let carregamentoGoogleMaps: Promise<typeof google.maps> | null = null;

function obterGoogleMaps(): typeof google.maps | undefined {
  return (window as GoogleWindow).google?.maps;
}

function carregarGoogleMaps(): Promise<typeof google.maps> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Google Maps indisponível no servidor"));
  }

  const googleMaps = obterGoogleMaps();
  if (googleMaps) {
    return Promise.resolve(googleMaps);
  }

  if (carregamentoGoogleMaps) {
    return carregamentoGoogleMaps;
  }

  if (!CHAVE_MAPS) {
    return Promise.reject(
      new Error("NEXT_PUBLIC_GOOGLE_MAPS_DEMO_API_KEY não configurada"),
    );
  }

  carregamentoGoogleMaps = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(CHAVE_MAPS)}`;
    script.async = true;
    script.defer = true;
    script.onload = () => {
      const maps = obterGoogleMaps();
      if (maps) {
        resolve(maps);
      } else {
        carregamentoGoogleMaps = null;
        reject(new Error("Google Maps não foi inicializado"));
      }
    };
    script.onerror = () => {
      carregamentoGoogleMaps = null;
      reject(new Error("Falha ao carregar o Google Maps"));
    };
    document.head.appendChild(script);
  });

  return carregamentoGoogleMaps;
}

function escaparHtml(valor: string): string {
  return valor
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function criarConteudo(marcador: MarcadorMapa): string {
  const subtitulo = marcador.subtitulo
    ? `<br/>${escaparHtml(marcador.subtitulo)}`
    : "";
  return `<strong>${escaparHtml(marcador.titulo)}</strong>${subtitulo}`;
}

function criarIcone(cor?: string): google.maps.Symbol | null {
  if (!cor) return null;
  return {
    path: google.maps.SymbolPath.CIRCLE,
    scale: 10,
    fillColor: cor,
    fillOpacity: 1,
    strokeColor: "#ffffff",
    strokeWeight: 3,
  };
}

function sincronizarMarcadores(
  maps: typeof google.maps,
  mapa: google.maps.Map,
  infoWindow: google.maps.InfoWindow,
  marcadores: MarcadorMapa[],
  atuais: Map<string, MarcadorGoogle>,
) {
  const idsAtuais = new Set(marcadores.map((m) => m.id));

  atuais.forEach((item, id) => {
    if (!idsAtuais.has(id)) {
      maps.event.clearInstanceListeners(item.marker);
      item.marker.setMap(null);
      atuais.delete(id);
    }
  });

  marcadores.forEach((m) => {
    const conteudo = criarConteudo(m);
    const existente = atuais.get(m.id);

    if (existente) {
      existente.marker.setPosition({ lat: m.latitude, lng: m.longitude });
      existente.marker.setTitle(m.titulo);
      existente.marker.setIcon(criarIcone(m.cor));
      existente.conteudo = conteudo;
      return;
    }

    const marker = new maps.Marker({
      position: { lat: m.latitude, lng: m.longitude },
      map: mapa,
      title: m.titulo,
      icon: criarIcone(m.cor) ?? undefined,
    });

    const item: MarcadorGoogle = { marker, conteudo };

    marker.addListener("click", () => {
      infoWindow.setContent(item.conteudo);
      infoWindow.open({ map: mapa, anchor: marker });
    });

    atuais.set(m.id, item);
  });
}

export function Mapa({
  marcadores = [],
  centro = [-22.744, -42.859],
  zoom = 13,
  altura = "100%",
  alturaMinima = 320,
}: MapaProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapaRef = useRef<google.maps.Map | null>(null);
  const mapsRef = useRef<typeof google.maps | null>(null);
  const infoWindowRef = useRef<google.maps.InfoWindow | null>(null);
  const marcadoresRef = useRef<Map<string, MarcadorGoogle>>(new Map());
  const marcadoresPropRef = useRef(marcadores);
  const centroRef = useRef(centro);
  const zoomRef = useRef(zoom);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    centroRef.current = centro;
    zoomRef.current = zoom;
  }, [centro, zoom]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let cancelado = false;
    let observador: ResizeObserver | null = null;
    const marcadoresAtuais = marcadoresRef.current;

    carregarGoogleMaps()
      .then((maps) => {
        if (cancelado || mapaRef.current) return;

        const mapa = new maps.Map(container, {
          center: {
            lat: centroRef.current[0],
            lng: centroRef.current[1],
          },
          zoom: zoomRef.current,
          zoomControl: true,
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: false,
        });

        const infoWindow = new maps.InfoWindow();

        mapaRef.current = mapa;
        mapsRef.current = maps;
        infoWindowRef.current = infoWindow;
        setErro(null);

        sincronizarMarcadores(
          maps,
          mapa,
          infoWindow,
          marcadoresPropRef.current,
          marcadoresRef.current,
        );

        observador = new ResizeObserver(() => {
          maps.event.trigger(mapa, "resize");
        });
        observador.observe(container);
      })
      .catch((erroCarregamento: unknown) => {
        if (cancelado) return;
        const mensagem =
          erroCarregamento instanceof Error
            ? erroCarregamento.message
            : "Não foi possível carregar o mapa";
        setErro(mensagem);
        toast.error(mensagem);
      });

    return () => {
      cancelado = true;
      observador?.disconnect();

      const maps = mapsRef.current;
      infoWindowRef.current?.close();
      infoWindowRef.current = null;

      marcadoresAtuais.forEach(({ marker }) => {
        if (maps) maps.event.clearInstanceListeners(marker);
        marker.setMap(null);
      });
      marcadoresAtuais.clear();

      if (maps && mapaRef.current) {
        maps.event.clearInstanceListeners(mapaRef.current);
      }
      mapaRef.current = null;
      mapsRef.current = null;
    };
  }, []);

  useEffect(() => {
    const mapa = mapaRef.current;
    if (!mapa) return;

    mapa.panTo({ lat: centro[0], lng: centro[1] });
    mapa.setZoom(zoom);
  }, [centro, zoom]);

  useEffect(() => {
    marcadoresPropRef.current = marcadores;

    const mapa = mapaRef.current;
    const maps = mapsRef.current;
    const infoWindow = infoWindowRef.current;
    if (!mapa || !maps || !infoWindow) return;

    sincronizarMarcadores(
      maps,
      mapa,
      infoWindow,
      marcadores,
      marcadoresRef.current,
    );
  }, [marcadores]);

  if (erro) {
    return (
      <div
        className="text-muted-foreground flex items-center justify-center p-4 text-sm"
        style={{
          width: "100%",
          height: altura,
          minHeight: alturaMinima,
        }}
      >
        {erro}
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      style={{
        width: "100%",
        height: altura,
        minHeight: alturaMinima,
        isolation: "isolate",
      }}
    />
  );
}
