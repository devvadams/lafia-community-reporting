"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  Search,
  RefreshCw,
  ArrowUpRight,
  Loader2,
  MapPin,
  FileDown,
  FileSpreadsheet,
} from "lucide-react";
import { toast } from "sonner";
import {
  CATEGORY_META,
  CATEGORY_OPTIONS,
  REVIEW_DECISION_META,
  REVIEW_DECISION_OPTIONS,
  REPORT_STATUS_META,
  REPORT_STATUS_OPTIONS,
  type CommunityReport,
  type DashboardSummary,
} from "@/lib/types";
import { LAFIA_WARDS } from "@/lib/wards";
import { exportReportsToExcel, exportReportsToPdf } from "@/lib/export";
import { formatDateShort } from "@/lib/utils";
import { CategoryBadge, ReviewDecisionBadge, StatusBadge } from "./Badges";
import { PageMotion } from "./BrandAndMotion";
import { Pagination } from "./Pagination";

const ADMIN_PAGE_SIZE = 8;

export function AdminDashboard() {
  const [reports, setReports] = useState<CommunityReport[]>([]);
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);

  const [category, setCategory] = useState("all");
  const [wardId, setWardId] = useState("all");
  const [decision, setDecision] = useState("all");
  const [status, setStatus] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [flaggedOnly, setFlaggedOnly] = useState(false);
  const [query, setQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [exporting, setExporting] = useState<"pdf" | "excel" | null>(null);

  const loadReports = useCallback(
    async (showToast = false) => {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (category !== "all") params.set("category", category);
        if (wardId !== "all") params.set("wardId", wardId);
        if (decision !== "all") params.set("decision", decision);
        if (status !== "all") params.set("status", status);
        if (dateFrom) params.set("dateFrom", dateFrom);
        if (dateTo) params.set("dateTo", dateTo);
        if (flaggedOnly) params.set("flaggedOnly", "true");
        if (query.trim()) params.set("q", query.trim());

        const res = await fetch(`/api/admin/reports?${params.toString()}`, {
          cache: "no-store",
        });
        const data = await res.json();
        if (!res.ok) {
          toast.error(data.error ?? "Could not load reports.");
          return;
        }
        setReports(data.reports ?? []);
        setSummary(data.summary ?? null);
        if (showToast) toast.success("Report queue refreshed.");
      } catch {
        toast.error("Network error while loading dashboard.");
      } finally {
        setLoading(false);
      }
    },
    [category, wardId, decision, status, dateFrom, dateTo, flaggedOnly, query]
  );

  useEffect(() => {
    const t = setTimeout(() => {
      loadReports(false);
    }, 150);
    return () => clearTimeout(t);
  }, [loadReports]);

  useEffect(() => {
    setCurrentPage(1);
  }, [category, wardId, decision, status, dateFrom, dateTo, flaggedOnly, query]);

  const clearFilters = () => {
    setCategory("all");
    setWardId("all");
    setDecision("all");
    setStatus("all");
    setDateFrom("");
    setDateTo("");
    setFlaggedOnly(false);
    setQuery("");
    setCurrentPage(1);
  };

  const totalPages = Math.max(1, Math.ceil(reports.length / ADMIN_PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedReports = reports.slice(
    (safePage - 1) * ADMIN_PAGE_SIZE,
    safePage * ADMIN_PAGE_SIZE
  );

  const handlePageChange = (nextPage: number) => {
    setCurrentPage(Math.min(Math.max(1, nextPage), totalPages));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleExportPdf = async () => {
    if (reports.length === 0) {
      toast.info("No reports available to export.");
      return;
    }
    setExporting("pdf");
    try {
      await exportReportsToPdf(reports);
      toast.success(`Exported ${reports.length} reports to PDF.`);
    } catch {
      toast.error("Could not generate PDF export. Please try again.");
    } finally {
      setExporting(null);
    }
  };

  const handleExportExcel = async () => {
    if (reports.length === 0) {
      toast.info("No reports available to export.");
      return;
    }
    setExporting("excel");
    try {
      await exportReportsToExcel(reports);
      toast.success(`Exported ${reports.length} reports to Excel.`);
    } catch {
      toast.error("Could not generate Excel export. Please try again.");
    } finally {
      setExporting(null);
    }
  };

  const hasActiveFilters =
    category !== "all" ||
    wardId !== "all" ||
    decision !== "all" ||
    status !== "all" ||
    Boolean(dateFrom) ||
    Boolean(dateTo) ||
    flaggedOnly ||
    Boolean(query.trim());

  const stats = [
    {
      label: "Total reports",
      value: summary?.total ?? "—",
      accent: "#000000",
    },
    {
      label: "Pending review",
      value: summary?.pendingReview ?? "—",
      accent: "#30AFFF",
    },
    {
      label: "Accepted (valid)",
      value: summary?.valid ?? "—",
      accent: "#2391FF",
    },
    {
      label: "Possible duplicates",
      value: summary?.flaggedPossibleDuplicates ?? "—",
      accent: "#E00000",
    },
  ];

  return (
    <PageMotion className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-14 lg:px-10">
      {/* Header row */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-black sm:text-3xl">
            Administrator dashboard
          </h1>
          <p className="mt-2 text-sm text-[#475569]">
            Review submitted reports, filter across the 13 Lafia wards, inspect
            advisory duplicate flags, and manage operational statuses.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportPdf}
            disabled={loading || reports.length === 0 || exporting !== null}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-[#E2E8F0] bg-white px-4 py-2.5 text-xs font-medium text-black transition-colors hover:border-[#E00000] hover:text-[#E00000] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {exporting === "pdf" ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <FileDown className="h-3.5 w-3.5" />
            )}
            Download PDF
          </button>

          <button
            type="button"
            onClick={handleExportExcel}
            disabled={loading || reports.length === 0 || exporting !== null}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-[#E2E8F0] bg-white px-4 py-2.5 text-xs font-medium text-black transition-colors hover:border-[#2391FF] hover:text-[#2391FF] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {exporting === "excel" ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <FileSpreadsheet className="h-3.5 w-3.5" />
            )}
            Download Excel
          </button>

          <button
            type="button"
            onClick={() => loadReports(true)}
            disabled={loading}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-[#E2E8F0] bg-white px-4 py-2.5 text-xs font-medium text-black transition-colors hover:border-black hover:bg-[#F6F8FB] disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Summary metric cards */}
      <div className="mt-8 grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-4">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="rounded-2xl border border-[#E2E8F0] bg-white p-6"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#64748B]">
                {stat.label}
              </span>
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: stat.accent }}
              />
            </div>
            <p className="mt-4 text-3xl font-semibold tabular-nums text-black">
              {stat.value}
            </p>
          </div>
        ))}
      </div>

      {/* Filters panel with generous padding */}
      <div className="mt-8 rounded-2xl border border-[#E2E8F0] bg-[#F6F8FB] p-6">
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-6">
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search reference or description..."
              aria-label="Search reports"
              className="w-full rounded-xl border border-[#E2E8F0] bg-white py-2.5 pl-10 pr-3.5 text-xs text-black placeholder:text-[#94A3B8] focus:border-[#2391FF] focus:outline-none"
            />
          </div>

          <select
            value={wardId}
            onChange={(e) => setWardId(e.target.value)}
            aria-label="Filter by Lafia ward"
            className="rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-xs text-black focus:border-[#2391FF] focus:outline-none"
          >
            <option value="all">All 13 Lafia wards</option>
            {LAFIA_WARDS.map((ward) => (
              <option key={ward.id} value={ward.id}>
                {ward.label}
              </option>
            ))}
            <option value="unassigned">Unassigned ward</option>
          </select>

          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            aria-label="Filter by category"
            className="rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-xs text-black focus:border-[#2391FF] focus:outline-none"
          >
            <option value="all">All categories</option>
            {CATEGORY_OPTIONS.map((key) => (
              <option key={key} value={key}>
                {CATEGORY_META[key].label}
              </option>
            ))}
          </select>

          <select
            value={decision}
            onChange={(e) => setDecision(e.target.value)}
            aria-label="Filter by review decision"
            className="rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-xs text-black focus:border-[#2391FF] focus:outline-none"
          >
            <option value="all">All review states</option>
            {REVIEW_DECISION_OPTIONS.map((key) => (
              <option key={key} value={key}>
                {REVIEW_DECISION_META[key].label}
              </option>
            ))}
          </select>

          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            aria-label="Filter by status"
            className="rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-xs text-black focus:border-[#2391FF] focus:outline-none"
          >
            <option value="all">All statuses</option>
            {REPORT_STATUS_OPTIONS.map((key) => (
              <option key={key} value={key}>
                {REPORT_STATUS_META[key].label}
              </option>
            ))}
          </select>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-[#E2E8F0] pt-4">
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[#64748B]">Date range:</span>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                aria-label="Date from"
                className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs text-black focus:border-[#2391FF] focus:outline-none"
              />
              <span className="text-[#94A3B8]">to</span>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                aria-label="Date to"
                className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs text-black focus:border-[#2391FF] focus:outline-none"
              />
            </div>

            <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-medium text-black">
              <input
                type="checkbox"
                checked={flaggedOnly}
                onChange={(e) => setFlaggedOnly(e.target.checked)}
                className="h-3.5 w-3.5 rounded accent-[#E00000]"
              />
              <span>Flagged duplicates only</span>
            </label>
          </div>

          <div className="flex items-center gap-4 text-xs">
            <span className="tabular-nums text-[#64748B]">
              {reports.length} {reports.length === 1 ? "result" : "results"}
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="font-medium text-[#2391FF] hover:underline"
              >
                Reset filters
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Report Queue */}
      <div className="mt-8 overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white">
        {loading ? (
          <div className="flex items-center justify-center py-24 text-sm text-[#64748B]">
            <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#2391FF]" />
            Loading report queue...
          </div>
        ) : reports.length === 0 ? (
          <div className="px-6 py-20 text-center">
            <p className="text-sm font-medium text-black">
              No reports match these filters
            </p>
            <p className="mt-1.5 text-xs text-[#64748B]">
              Adjust the ward, category, review decision, or date filter to see
              more submissions.
            </p>
          </div>
        ) : (
          <>
            {/* Desktop & Tablet Table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#E2E8F0] bg-[#F6F8FB] text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                  <tr>
                    <th className="px-6 py-4">Report</th>
                    <th className="px-4 py-4">Ward</th>
                    <th className="px-4 py-4">Category</th>
                    <th className="px-4 py-4">Submitted</th>
                    <th className="px-4 py-4">Review decision</th>
                    <th className="px-4 py-4">Status</th>
                    <th className="px-6 py-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {paginatedReports.map((r) => (
                    <tr
                      key={r.id}
                      className="transition-colors hover:bg-[#F6F8FB]/70"
                    >
                      <td className="max-w-xs px-6 py-5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-semibold tabular-nums text-black">
                            {r.referenceCode}
                          </span>
                          {r.duplicateCount > 0 && (
                            <span className="rounded-full border border-[#FCA5A5] bg-[#FDECEC] px-2 py-0.5 text-[10px] font-medium text-[#E00000]">
                              Possible duplicate
                            </span>
                          )}
                          {!r.location.withinStudyBoundary && (
                            <span className="rounded-full border border-[#CBD5E1] bg-[#F6F8FB] px-2 py-0.5 text-[10px] font-medium text-[#475569]">
                              Outside extent
                            </span>
                          )}
                        </div>
                        <p className="mt-1.5 line-clamp-1 text-xs text-[#475569]">
                          {r.description}
                        </p>
                      </td>
                      <td className="px-4 py-5 text-xs text-[#334155]">
                        {r.location.administrativeAreaName ?? "Unassigned"}
                      </td>
                      <td className="px-4 py-5">
                        <CategoryBadge category={r.category} />
                      </td>
                      <td className="whitespace-nowrap px-4 py-5 text-xs tabular-nums text-[#64748B]">
                        {formatDateShort(r.submittedAt)}
                      </td>
                      <td className="px-4 py-5">
                        <ReviewDecisionBadge decision={r.reviewDecision} />
                      </td>
                      <td className="px-4 py-5">
                        <StatusBadge status={r.status} />
                      </td>
                      <td className="whitespace-nowrap px-6 py-5 text-right">
                        <Link
                          href={`/admin/reports/${r.id}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] px-3.5 py-2 text-xs font-medium text-black transition-colors hover:border-[#2391FF] hover:text-[#2391FF]"
                        >
                          Review
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile stacked cards */}
            <div className="divide-y divide-[#E2E8F0] md:hidden">
              {paginatedReports.map((r) => (
                <Link
                  key={r.id}
                  href={`/admin/reports/${r.id}`}
                  className="block p-6 transition-colors hover:bg-[#F6F8FB]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold tabular-nums text-black">
                      {r.referenceCode}
                    </span>
                    <span className="text-[11px] tabular-nums text-[#64748B]">
                      {formatDateShort(r.submittedAt)}
                    </span>
                  </div>
                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                    <CategoryBadge category={r.category} />
                    {r.location.administrativeAreaName && (
                      <span className="rounded-full border border-[#E2E8F0] bg-[#F6F8FB] px-2 py-0.5 text-[10px] font-medium text-[#334155]">
                        {r.location.administrativeAreaName}
                      </span>
                    )}
                    {r.duplicateCount > 0 && (
                      <span className="rounded-full border border-[#FCA5A5] bg-[#FDECEC] px-2 py-0.5 text-[10px] font-medium text-[#E00000]">
                        Possible duplicate
                      </span>
                    )}
                  </div>
                  <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-[#475569]">
                    {r.description}
                  </p>
                  <div className="mt-3.5 flex flex-wrap items-center gap-2">
                    <ReviewDecisionBadge decision={r.reviewDecision} />
                    <StatusBadge status={r.status} />
                  </div>
                  <div className="mt-3 flex items-center gap-1 text-[11px] tabular-nums text-[#64748B]">
                    <MapPin className="h-3 w-3 text-[#2391FF]" />
                    {r.location.latitude.toFixed(4)},{" "}
                    {r.location.longitude.toFixed(4)}
                  </div>
                </Link>
              ))}
            </div>

            <Pagination
              currentPage={safePage}
              totalItems={reports.length}
              pageSize={ADMIN_PAGE_SIZE}
              onPageChange={handlePageChange}
            />
          </>
        )}
      </div>

      <p className="mt-5 text-xs leading-relaxed text-[#64748B]">
        Ward labels reflect resident selections or approximate coordinate
        suggestions until official Lafia LGA polygon boundaries are imported.
        Duplicate flags are advisory and never automatically delete or reject
        reports.
      </p>
    </PageMotion>
  );
}
