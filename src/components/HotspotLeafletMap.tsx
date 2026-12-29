"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import { HeatLayer, type HeatLatLng } from "leaflet.heat";
import {
  CATEGORY_META,
  REPORT_STATUS_META,
  REVIEW_DECISION_META,
  type MapReportPoint,
} from "@/lib/types";
import {
  LAFIA_CENTER,
  LAFIA_DEFAULT_ZOOM,
  LAFIA_STUDY_RECTANGLE,
} from "@/lib/geo";
import { formatDateShort } from "@/lib/utils";

interface HotspotLeafletMapProps {
  points: MapReportPoint[];
  showHeatmap: boolean;
  showPoints: boolean;
  showStudyExtent: boolean;
  heatRadius: number;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export default function HotspotLeafletMap({
  points,
  showHeatmap,
  showPoints,
  showStudyExtent,
  heatRadius,
}: HotspotLeafletMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const heatLayerRef = useRef<L.Layer | null>(null);
  const pointsGroupRef = useRef<L.LayerGroup | null>(null);
  const extentLayerRef = useRef<L.Rectangle | null>(null);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const tileUrl =
      process.env.NEXT_PUBLIC_MAP_TILE_URL ||
      "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png";
    const attribution =
      process.env.NEXT_PUBLIC_MAP_ATTRIBUTION ||
      "&copy; OpenStreetMap contributors";

    const map = L.map(containerRef.current, {
      center: LAFIA_CENTER,
      zoom: LAFIA_DEFAULT_ZOOM,
      zoomControl: true,
    });

    L.tileLayer(tileUrl, {
      attribution,
      maxZoom: 19,
    }).addTo(map);

    extentLayerRef.current = L.rectangle(LAFIA_STUDY_RECTANGLE, {
      color: "#059669",
      weight: 1.5,
      dashArray: "6 6",
      fillColor: "#059669",
      fillOpacity: 0.03,
      interactive: false,
    }).addTo(map);

    pointsGroupRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      heatLayerRef.current = null;
      pointsGroupRef.current = null;
      extentLayerRef.current = null;
    };
  }, []);

  // Toggle study extent rectangle
  useEffect(() => {
    const map = mapRef.current;
    const extent = extentLayerRef.current;
    if (!map || !extent) return;
    if (showStudyExtent) {
      if (!map.hasLayer(extent)) extent.addTo(map);
    } else {
      if (map.hasLayer(extent)) map.removeLayer(extent);
    }
  }, [showStudyExtent]);

  // Update heatmap strictly from accepted ('valid') reports inside points
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (heatLayerRef.current) {
      map.removeLayer(heatLayerRef.current);
      heatLayerRef.current = null;
    }

    if (!showHeatmap) return;

    const acceptedCoords: HeatLatLng[] = points
      .filter((p) => p.reviewDecision === "valid")
      .map((p) => [p.latitude, p.longitude, 0.85]);

    if (acceptedCoords.length === 0) return;

    // leaflet.heat v1.0.1 types extend Leaflet v2's generic L.Layer<T>, while
    // @types/leaflet v1.9 declares a non-generic L.Layer; cast to L.Layer for TS.
    const layer = new HeatLayer(acceptedCoords, {
      radius: heatRadius,
      blur: Math.round(heatRadius * 0.72),
      maxZoom: 16,
      minOpacity: 0.35,
      gradient: {
        0.25: "#06B6D4",
        0.58: "#059669",
        1.0: "#E11D48",
      },
    }) as unknown as L.Layer;
    layer.addTo(map);
    heatLayerRef.current = layer;
  }, [points, showHeatmap, heatRadius]);

  // Update point markers (no PII / email rendered)
  useEffect(() => {
    const group = pointsGroupRef.current;
    if (!group) return;

    group.clearLayers();
    if (!showPoints) return;

    for (const pt of points) {
      const cat = CATEGORY_META[pt.category];
      const statusMeta = REPORT_STATUS_META[pt.status];
      const reviewMeta = REVIEW_DECISION_META[pt.reviewDecision];
      const isPending = pt.reviewDecision === "pending_review";

      const marker = L.circleMarker([pt.latitude, pt.longitude], {
        radius: isPending ? 6.5 : 7.5,
        color: isPending ? "#000000" : "#FFFFFF",
        weight: isPending ? 2 : 2.2,
        dashArray: isPending ? "3 2" : undefined,
        fillColor: cat.color,
        fillOpacity: isPending ? 0.45 : 0.92,
      });

      const truncated =
        pt.description.length > 130
          ? `${pt.description.slice(0, 127)}...`
          : pt.description;

      const wardLine = pt.administrativeAreaName
        ? `<div class="lafia-popup-ward">${escapeHtml(pt.administrativeAreaName)}</div>`
        : "";

      const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
        `${pt.latitude},${pt.longitude}`
      )}&travelmode=driving`;

      const popupHtml = `
        <div class="lafia-popup-card">
          <div class="lafia-popup-top">
            <span class="lafia-popup-ref">${escapeHtml(pt.referenceCode)}</span>
            <span class="lafia-popup-cat" style="color:${cat.color};background:${cat.tint};">${escapeHtml(cat.label)}</span>
          </div>
          ${wardLine}
          <p class="lafia-popup-desc">${escapeHtml(truncated)}</p>
          <div class="lafia-popup-tags">
            <span class="lafia-popup-pill" style="background:${reviewMeta.bg};color:${reviewMeta.text};border:1px solid ${reviewMeta.border};">${escapeHtml(reviewMeta.label)}</span>
            <span class="lafia-popup-pill" style="background:${statusMeta.bg};color:${statusMeta.text};">${escapeHtml(statusMeta.label)}</span>
          </div>
          <div class="lafia-popup-footer">
            <span>${escapeHtml(formatDateShort(pt.submittedAt))}</span>
            <span style="display:flex;align-items:center;gap:10px;">
              <a href="${directionsUrl}" target="_blank" rel="noopener noreferrer" class="lafia-popup-link">Directions ↗</a>
              <a href="/admin/reports/${encodeURIComponent(pt.id)}" class="lafia-popup-link">Review →</a>
            </span>
          </div>
        </div>
      `;

      marker.bindPopup(popupHtml);
      marker.addTo(group);
    }
  }, [points, showPoints]);

  return (
    <div
      ref={containerRef}
      className="h-[460px] w-full overflow-hidden rounded-2xl border border-[#E2E8F0] sm:h-[540px]"
      aria-label="Administrative Lafia report points and descriptive density heatmap"
    />
  );
}
