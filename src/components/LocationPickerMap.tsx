"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import {
  LAFIA_CENTER,
  LAFIA_DEFAULT_ZOOM,
  LAFIA_STUDY_RECTANGLE,
} from "@/lib/geo";

interface LocationPickerMapProps {
  latitude: number | null;
  longitude: number | null;
  onSelect: (lat: number, lng: number) => void;
  readonly?: boolean;
  heightClass?: string;
}

function createPinIcon(color = "#2391FF") {
  return L.divIcon({
    className: "custom-lafia-pin",
    html: `<div style="width:22px;height:22px;border-radius:9999px;background:${color};border:3px solid #FFFFFF;box-shadow:0 3px 10px rgba(0,0,0,0.28);"></div>`,
    iconSize: [22, 22],
    iconAnchor: [11, 11],
  });
}

export default function LocationPickerMap({
  latitude,
  longitude,
  onSelect,
  readonly = false,
  heightClass = "h-[360px]",
}: LocationPickerMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const tileUrl =
      process.env.NEXT_PUBLIC_MAP_TILE_URL ||
      "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png";
    const attribution =
      process.env.NEXT_PUBLIC_MAP_ATTRIBUTION ||
      "&copy; OpenStreetMap contributors";

    const initialCenter: [number, number] =
      latitude !== null && longitude !== null
        ? [latitude, longitude]
        : LAFIA_CENTER;

    const map = L.map(containerRef.current, {
      center: initialCenter,
      zoom: readonly ? 15 : LAFIA_DEFAULT_ZOOM,
      zoomControl: true,
      scrollWheelZoom: !readonly,
    });

    L.tileLayer(tileUrl, {
      attribution,
      maxZoom: 19,
    }).addTo(map);

    // Draw approximate Lafia LGA study extent rectangle
    L.rectangle(LAFIA_STUDY_RECTANGLE, {
      color: "#30AFFF",
      weight: 1.5,
      dashArray: "6 6",
      fillColor: "#30AFFF",
      fillOpacity: 0.03,
      interactive: false,
    }).addTo(map);

    if (!readonly) {
      map.on("click", (e: L.LeafletMouseEvent) => {
        onSelectRef.current(
          Number(e.latlng.lat.toFixed(6)),
          Number(e.latlng.lng.toFixed(6))
        );
      });
    }

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
    // Initialize map once per mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [readonly]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (latitude !== null && longitude !== null) {
      const latlng: [number, number] = [latitude, longitude];
      if (!markerRef.current) {
        const marker = L.marker(latlng, {
          draggable: !readonly,
          icon: createPinIcon("#2391FF"),
        }).addTo(map);

        if (!readonly) {
          marker.on("dragend", () => {
            const pos = marker.getLatLng();
            onSelectRef.current(
              Number(pos.lat.toFixed(6)),
              Number(pos.lng.toFixed(6))
            );
          });
        }
        markerRef.current = marker;
      } else {
        markerRef.current.setLatLng(latlng);
      }

      const targetZoom = Math.max(map.getZoom(), 14);
      map.setView(latlng, targetZoom, { animate: true, duration: 0.2 });
    }
  }, [latitude, longitude, readonly]);

  return (
    <div
      ref={containerRef}
      className={`w-full overflow-hidden rounded-xl border border-[#E2E8F0] ${heightClass}`}
      aria-label={
        readonly
          ? "Report location map"
          : "Interactive map to select report location"
      }
    />
  );
}
