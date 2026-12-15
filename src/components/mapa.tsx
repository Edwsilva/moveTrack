"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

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

const iconePadrao = L.icon({
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

function criarIconeMotorista(cor: string) {
  return L.divIcon({
    className: "bg-transparent border-none",
    html: `<div style="
      width: 24px; height: 24px; border-radius: 50%;
      background: ${cor}; border: 3px solid white;
      box-shadow: 0 2px 6px rgba(0,0,0,0.3);
    "></div>`,
    iconSize: [24, 24],
    iconAnchor: [12, 12],
    popupAnchor: [0, -14],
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
  const mapaRef = useRef<L.Map | null>(null);
  const marcadoresRef = useRef<Map<string, L.Marker>>(new Map());
  const centroRef = useRef(centro);
  const zoomRef = useRef(zoom);

  useEffect(() => {
    centroRef.current = centro;
    zoomRef.current = zoom;
  }, [centro, zoom]);

  useEffect(() => {
    if (!containerRef.current || mapaRef.current) return;

    const mapa = L.map(containerRef.current, {
      center: centroRef.current,
      zoom: zoomRef.current,
      zoomControl: true,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        '&copy; <a href="https://openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 19,
    }).addTo(mapa);

    mapaRef.current = mapa;
    const marcadoresAtuais = marcadoresRef.current;

    const elemento = containerRef.current;
    const observador = new ResizeObserver(() => mapa.invalidateSize());
    observador.observe(elemento);

    return () => {
      observador.disconnect();
      mapa.remove();
      mapaRef.current = null;
      marcadoresAtuais.clear();
    };
  }, []);

  // Atualiza centro quando mudar
  useEffect(() => {
    const mapa = mapaRef.current;
    if (!mapa) return;

    mapa.flyTo(centro, zoom, { duration: 1 });
  }, [centro, zoom]);

  useEffect(() => {
    const mapa = mapaRef.current;
    if (!mapa) return;

    const idsAtuais = new Set(marcadores.map((m) => m.id));

    marcadoresRef.current.forEach((marker, id) => {
      if (!idsAtuais.has(id)) {
        marker.remove();
        marcadoresRef.current.delete(id);
      }
    });

    marcadores.forEach((m) => {
      if (marcadoresRef.current.has(m.id)) {
        const marker = marcadoresRef.current.get(m.id)!;
        marker.setLatLng([m.latitude, m.longitude]);
        return;
      }

      const icone = m.cor
        ? criarIconeMotorista(m.cor)
        : iconePadrao;

      const marker = L.marker([m.latitude, m.longitude], { icon: icone })
        .addTo(mapa)
        .bindPopup(
          `<strong>${m.titulo}</strong>${m.subtitulo ? `<br/>${m.subtitulo}` : ""}`,
        );

      marcadoresRef.current.set(m.id, marker);
    });
  }, [marcadores]);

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
