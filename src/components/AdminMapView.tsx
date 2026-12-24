"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useState } from "react";
import { RefreshCw, Info, Loader2 } from "lucide-react";
import { toast } from "sonner";
import {
  CATEGORY_META,
  CATEGORY_OPTIONS,
  type MapReportPoint,
} from "@/lib/types";
import { LAFIA_WARDS } from "@/lib/wards";
import { formatDateTime } from "@/lib/utils";
import { PageMotion } from "./BrandAndMotion";

const HotspotLeafletMap = dynamic(() => import("./HotspotLeafletMap"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[460px] w-full items-center justify-center rounded-2xl border border-[#E2E8F0] bg-[#F6F8FB] text-sm text-[#64748B] sm:h-[540px]">
      <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#2391FF]" />
      Initialising Leaflet map...
    </div>
  ),
});

export function AdminMapView() {
  const [points, setPoints] = useState<MapReportPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshedAt, setRefreshedAt] = useState<string | null>(null);

  // Filters
  const [category, setCategory] = useState("all");
  const [wardId, setWardId] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [includePending, setIncludePending] = useState(false);

  // Layer toggles
  const [showHeatmap, setShowHeatmap] = useState(true);
  const [showPoints, setShowPoints] = useState(true);
  const [showStudyExtent, setShowStudyExtent] = useState(true);
  const [heatRadius, setHeatRadius] = useState(32);

  const loadMapData = useCallback(
    async (notify = false) => {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (category !== "all") params.set("category", category);
        if (wardId !== "all") params.set("wardId", wardId);
        if (dateFrom) params.set("dateFrom", dateFrom);
        if (dateTo) params.set("dateTo", dateTo);
        if (includePending) params.set("includePending", "true");

        const res = await fetch(`/api/admin/map?${params.toString()}`, {
          cache: "no-store",
        });
        const data = await res.json();
        if (!res.ok) {
          toast.error(data.error ?? "Unable to load map data.");
          return;
        }
        setPoints(data.points ?? []);
        setRefreshedAt(data.refreshedAt ?? new Date().toISOString());
        if (notify) toast.success("Map data refreshed.");
      } catch {
        toast.error("Network error while refreshing map.");
      } finally {
        setLoading(false);
      }
    },
    [category, wardId, dateFrom, dateTo, includePending]
  );

  useEffect(() => {
    loadMapData(false);
  }, [loadMapData]);

  const acceptedCount = points.filter((p) => p.reviewDecision === "valid").length;
  const pendingCount = points.filter(
    (p) => p.reviewDecision === "pending_review"
  ).length;

  return (
    <PageMotion className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-14 lg:px-10">
      {/* Page heading */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-black sm:text-3xl">
            Hotspot map
          </h1>
          <p className="mt-1.5 text-sm text-[#475569]">
            Interactive Leaflet map and descriptive density layer built from
            accepted (<strong className="font-medium text-black">Valid</strong>)
            reports.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {refreshedAt && (
            <span className="hidden text-xs tabular-nums text-[#64748B] sm:inline">
              Updated {formatDateTime(refreshedAt)}
            </span>
          )}
          <button
            type="button"
            onClick={() => loadMapData(true)}
            disabled={loading}
            className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#2391FF] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#1A7FE6] disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh map
          </button>
        </div>
      </div>

      {/* Required FR-25 / AC-17 Interpretation Banner */}
      <div className="mt-6 flex items-start gap-3 rounded-2xl border border-[#CBD5E1] bg-[#F6F8FB] px-5 py-4 text-xs leading-relaxed text-[#334155]">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#2391FF]" />
        <p>
          <strong className="font-semibold text-black">
            Descriptive heatmap only:
          </strong>{" "}
          higher density reflects a greater concentration of accepted reports in
          the available dataset. It does not prove underlying incident
          prevalence, cover every incident across Lafia LGA, or predict future
          risk. Rejected and duplicate reports are excluded.
        </p>
      </div>

      {/* Workspace grid: Map + Controls */}
      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <HotspotLeafletMap
            points={points}
            showHeatmap={showHeatmap}
            showPoints={showPoints}
            showStudyExtent={showStudyExtent}
            heatRadius={heatRadius}
          />
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#64748B]">
            <span className="tabular-nums">
              Showing {acceptedCount} accepted{" "}
              {acceptedCount === 1 ? "report" : "reports"} in heatmap
              {includePending && pendingCount > 0
                ? ` · ${pendingCount} pending overlay (excluded from heatmap)`
                : ""}
            </span>
            <span>No resident emails or personal details exposed</span>
          </div>
        </div>

        {/* Right sidebar controls */}
        <aside className="space-y-6 lg:col-span-4">
          <section className="rounded-2xl border border-[#E2E8F0] bg-white p-6">
            <h2 className="text-sm font-semibold text-black">Filters</h2>

            <div className="mt-4 space-y-4 text-xs">
              <div>
                <label
                  htmlFor="map-ward"
                  className="mb-1.5 block font-medium text-[#475569]"
                >
                  Ward in Lafia LGA
                </label>
                <select
                  id="map-ward"
                  value={wardId}
                  onChange={(e) => setWardId(e.target.value)}
                  className="w-full rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-black focus:border-[#2391FF] focus:outline-none"
                >
                  <option value="all">All 13 Lafia wards</option>
                  {LAFIA_WARDS.map((ward) => (
                    <option key={ward.id} value={ward.id}>
                      {ward.label}
                    </option>
                  ))}
                  <option value="unassigned">Unassigned ward</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="map-category"
                  className="mb-1.5 block font-medium text-[#475569]"
                >
                  Category
                </label>
                <select
                  id="map-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-black focus:border-[#2391FF] focus:outline-none"
                >
                  <option value="all">All categories</option>
                  {CATEGORY_OPTIONS.map((key) => (
                    <option key={key} value={key}>
                      {CATEGORY_META[key].label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="map-from"
                    className="mb-1.5 block font-medium text-[#475569]"
                  >
                    From
                  </label>
                  <input
                    id="map-from"
                    type="date"
                    value={dateFrom}
                    onChange={(e) => setDateFrom(e.target.value)}
                    className="w-full rounded-xl border border-[#E2E8F0] px-2.5 py-2 text-black focus:border-[#2391FF] focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="map-to"
                    className="mb-1.5 block font-medium text-[#475569]"
                  >
                    To
                  </label>
                  <input
                    id="map-to"
                    type="date"
                    value={dateTo}
                    onChange={(e) => setDateTo(e.target.value)}
                    className="w-full rounded-xl border border-[#E2E8F0] px-2.5 py-2 text-black focus:border-[#2391FF] focus:outline-none"
                  />
                </div>
              </div>

              <p className="rounded-xl bg-[#F6F8FB] px-3.5 py-3 text-[11px] leading-relaxed text-[#64748B]">
                Ward assignments reflect resident selections or approximate
                coordinate suggestions until verified polygon boundaries are
                imported.
              </p>

              {(category !== "all" || wardId !== "all" || dateFrom || dateTo) && (
                <button
                  type="button"
                  onClick={() => {
                    setCategory("all");
                    setWardId("all");
                    setDateFrom("");
                    setDateTo("");
                  }}
                  className="font-medium text-[#2391FF] hover:underline"
                >
                  Clear filters
                </button>
              )}
            </div>
          </section>

          <section className="rounded-2xl border border-[#E2E8F0] bg-white p-6">
            <h2 className="text-sm font-semibold text-black">Layers</h2>

            <div className="mt-4 space-y-3 text-xs">
              <label className="flex cursor-pointer items-center justify-between gap-3">
                <span className="font-medium text-[#334155]">
                  Accepted density heatmap
                </span>
                <input
                  type="checkbox"
                  checked={showHeatmap}
                  onChange={(e) => setShowHeatmap(e.target.checked)}
                  className="h-4 w-4 rounded accent-[#2391FF]"
                />
              </label>

              {showHeatmap && (
                <div className="rounded-xl bg-[#F6F8FB] px-3 py-2.5">
                  <div className="flex items-center justify-between text-[11px] text-[#64748B]">
                    <span>Heat radius</span>
                    <span className="tabular-nums font-medium text-black">
                      {heatRadius} px
                    </span>
                  </div>
                  <input
                    type="range"
                    min={18}
                    max={54}
                    value={heatRadius}
                    onChange={(e) => setHeatRadius(Number(e.target.value))}
                    className="mt-2 w-full accent-[#2391FF]"
                  />
                </div>
              )}

              <label className="flex cursor-pointer items-center justify-between gap-3">
                <span className="font-medium text-[#334155]">
                  Report point markers
                </span>
                <input
                  type="checkbox"
                  checked={showPoints}
                  onChange={(e) => setShowPoints(e.target.checked)}
                  className="h-4 w-4 rounded accent-[#2391FF]"
                />
              </label>

              <label className="flex cursor-pointer items-center justify-between gap-3">
                <span className="font-medium text-[#334155]">
                  Lafia study extent box
                </span>
                <input
                  type="checkbox"
                  checked={showStudyExtent}
                  onChange={(e) => setShowStudyExtent(e.target.checked)}
                  className="h-4 w-4 rounded accent-[#2391FF]"
                />
              </label>

              <div className="border-t border-[#E2E8F0] pt-3">
                <label className="flex cursor-pointer items-start justify-between gap-3">
                  <div>
                    <span className="block font-medium text-[#334155]">
                      Overlay pending review points
                    </span>
                    <span className="text-[11px] text-[#64748B]">
                      Dashed rings only; never counted in heatmap.
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={includePending}
                    onChange={(e) => setIncludePending(e.target.checked)}
                    className="mt-0.5 h-4 w-4 shrink-0 rounded accent-black"
                  />
                </label>
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-[#E2E8F0] bg-white p-6">
            <h2 className="text-sm font-semibold text-black">Legend</h2>

            <div className="mt-3.5 space-y-2 text-xs">
              {CATEGORY_OPTIONS.map((key) => {
                const cat = CATEGORY_META[key];
                return (
                  <div key={key} className="flex items-center gap-2.5">
                    <span
                      className="h-2.5 w-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: cat.color }}
                    />
                    <span className="text-[#334155]">{cat.label}</span>
                  </div>
                );
              })}
            </div>

            <div className="mt-4 border-t border-[#E2E8F0] pt-3.5">
              <p className="text-[11px] font-medium text-[#64748B]">
                Relative report concentration
              </p>
              <div
                className="mt-2 h-2.5 w-full rounded-full"
                style={{
                  background:
                    "linear-gradient(90deg, #30AFFF 0%, #2391FF 52%, #E00000 100%)",
                }}
              />
              <div className="mt-1 flex justify-between text-[10px] text-[#64748B]">
                <span>Lower</span>
                <span>Higher</span>
              </div>
            </div>
          </section>
        </aside>
      </div>
    </PageMotion>
  );
}
