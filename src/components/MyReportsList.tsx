"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { MapPin, ChevronDown, Loader2, Search } from "lucide-react";
import { toast } from "sonner";
import {
  CATEGORY_META,
  CATEGORY_OPTIONS,
  REPORT_STATUS_OPTIONS,
  REPORT_STATUS_META,
  REVIEW_DECISION_META,
  REVIEW_DECISION_OPTIONS,
  type CommunityReport,
} from "@/lib/types";
import { LAFIA_WARDS } from "@/lib/wards";
import { formatCoordinates, formatDateTime } from "@/lib/utils";
import { CategoryBadge, ReviewDecisionBadge, StatusBadge } from "./Badges";
import { PageMotion } from "./BrandAndMotion";
import { Pagination } from "./Pagination";

const RESIDENT_PAGE_SIZE = 6;

export function MyReportsList() {
  const [reports, setReports] = useState<CommunityReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Filters & Pagination
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [wardId, setWardId] = useState("all");
  const [decision, setDecision] = useState("all");
  const [status, setStatus] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/reports", { cache: "no-store" });
        const data = await res.json();
        if (!res.ok) {
          toast.error(data.error ?? "Unable to load your reports.");
          return;
        }
        if (active) setReports(data.reports ?? []);
      } catch {
        toast.error("Network error while loading reports.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const filteredReports = useMemo(() => {
    const q = query.trim().toLowerCase();
    return reports.filter((r) => {
      if (category !== "all" && r.category !== category) return false;
      if (decision !== "all" && r.reviewDecision !== decision) return false;
      if (status !== "all" && r.status !== status) return false;
      if (wardId !== "all") {
        if (wardId === "unassigned") {
          if (r.location.administrativeAreaId) return false;
        } else if (r.location.administrativeAreaId !== wardId) {
          return false;
        }
      }
      if (
        q &&
        !r.referenceCode.toLowerCase().includes(q) &&
        !r.description.toLowerCase().includes(q) &&
        !(r.location.administrativeAreaName ?? "").toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [reports, query, category, wardId, decision, status]);

  const hasActiveFilters =
    Boolean(query.trim()) ||
    category !== "all" ||
    wardId !== "all" ||
    decision !== "all" ||
    status !== "all";

  const clearFilters = () => {
    setQuery("");
    setCategory("all");
    setWardId("all");
    setDecision("all");
    setStatus("all");
    setCurrentPage(1);
  };

  // Reset to page 1 whenever filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [query, category, wardId, decision, status]);

  const totalPages = Math.max(1, Math.ceil(filteredReports.length / RESIDENT_PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedReports = filteredReports.slice(
    (safePage - 1) * RESIDENT_PAGE_SIZE,
    safePage * RESIDENT_PAGE_SIZE
  );

  const handlePageChange = (nextPage: number) => {
    setCurrentPage(Math.min(Math.max(1, nextPage), totalPages));
    setExpandedId(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <PageMotion className="mx-auto max-w-6xl px-5 py-12 sm:px-8 sm:py-16 lg:px-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-black sm:text-3xl">
            My submitted reports
          </h1>
          <p className="mt-2 text-sm text-[#475569]">
            Review decision and operational status are tracked separately for
            every submission.
          </p>
        </div>
        {reports.length > 0 && (
          <p className="text-xs font-medium text-[#64748B] tabular-nums">
            Showing {filteredReports.length} of {reports.length}{" "}
            {reports.length === 1 ? "report" : "reports"}
          </p>
        )}
      </div>

      {/* Filters Bar */}
      {reports.length > 0 && (
        <div className="mt-8 rounded-2xl border border-[#E2E8F0] bg-[#F6F8FB] p-5 sm:p-6">
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-5">
            <div className="relative sm:col-span-2 lg:col-span-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search ref or text..."
                aria-label="Search my reports"
                className="w-full rounded-xl border border-[#E2E8F0] bg-white py-2.5 pl-10 pr-3 text-xs text-black placeholder:text-[#94A3B8] focus:border-[#2391FF] focus:outline-none"
              />
            </div>

            <select
              value={wardId}
              onChange={(e) => setWardId(e.target.value)}
              aria-label="Filter by ward"
              className="rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-xs text-black focus:border-[#2391FF] focus:outline-none"
            >
              <option value="all">All Lafia wards</option>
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
              aria-label="Filter by operational status"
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

          {hasActiveFilters && (
            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={clearFilters}
                className="text-xs font-medium text-[#2391FF] hover:underline"
              >
                Reset filters
              </button>
            </div>
          )}
        </div>
      )}

      {loading ? (
        <div className="mt-8 flex items-center justify-center rounded-2xl border border-[#E2E8F0] bg-[#F6F8FB] py-20 text-sm text-[#64748B]">
          <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#2391FF]" />
          Loading your reports...
        </div>
      ) : reports.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-[#E2E8F0] bg-[#F6F8FB] px-6 py-20 text-center">
          <p className="text-base font-medium text-black">
            No reports submitted yet
          </p>
          <p className="mt-2 text-sm text-[#64748B]">
            Start by reporting an infrastructure, flooding, security, or
            public-health concern in Lafia.
          </p>
          <Link
            href="/report"
            className="mt-6 inline-block rounded-xl bg-[#2391FF] px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-[#1A7FE6]"
          >
            Submit your first report
          </Link>
        </div>
      ) : filteredReports.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-[#E2E8F0] bg-white px-6 py-16 text-center">
          <p className="text-sm font-medium text-black">
            No reports match your selected filters
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="mt-4 rounded-xl border border-[#E2E8F0] px-4 py-2 text-xs font-medium text-black hover:border-[#2391FF] hover:text-[#2391FF]"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <div className="mt-8 overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white">
          <div className="divide-y divide-[#E2E8F0]">
            {paginatedReports.map((report) => {
            const expanded = expandedId === report.id;
            const currentStep = REPORT_STATUS_META[report.status].step;

            return (
              <article
                key={report.id}
                className="overflow-hidden bg-white transition-colors hover:bg-[#F6F8FB]/50"
              >
                <button
                  type="button"
                  onClick={() =>
                    setExpandedId((prev) =>
                      prev === report.id ? null : report.id
                    )
                  }
                  className="flex w-full flex-col gap-4 p-6 text-left sm:p-7"
                  aria-expanded={expanded}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="text-xs font-semibold tabular-nums text-[#64748B]">
                        {report.referenceCode}
                      </span>
                      <CategoryBadge category={report.category} />
                      {report.location.administrativeAreaName && (
                        <span className="rounded-full border border-[#E2E8F0] bg-[#F6F8FB] px-2.5 py-0.5 text-[11px] font-medium text-[#334155]">
                          {report.location.administrativeAreaName}
                        </span>
                      )}
                      {report.isTestData && (
                        <span className="rounded-full bg-[#F6F8FB] px-2 py-0.5 text-[11px] text-[#64748B] border border-[#E2E8F0]">
                          Controlled test data
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-xs text-[#64748B]">
                      <span>{formatDateTime(report.submittedAt)}</span>
                      <ChevronDown
                        className={`h-4 w-4 transition-transform ${
                          expanded ? "rotate-180" : ""
                        }`}
                      />
                    </div>
                  </div>

                  <p className="line-clamp-2 text-sm leading-relaxed text-black">
                    {report.description}
                  </p>

                  <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                    <div className="flex flex-wrap items-center gap-4 text-xs">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[#64748B]">Review:</span>
                        <ReviewDecisionBadge decision={report.reviewDecision} />
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[#64748B]">Status:</span>
                        <StatusBadge status={report.status} />
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs tabular-nums text-[#64748B]">
                      <MapPin className="h-3.5 w-3.5 text-[#2391FF]" />
                      {formatCoordinates(
                        report.location.latitude,
                        report.location.longitude
                      )}
                    </span>
                  </div>
                </button>

                <AnimatePresence initial={false}>
                  {expanded && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                      className="overflow-hidden border-t border-[#E2E8F0] bg-[#F6F8FB]"
                    >
                      <div className="space-y-6 p-6 sm:p-7">
                        <div>
                          <p className="text-xs font-medium text-[#64748B]">
                            Full description
                          </p>
                          <p className="mt-2 text-sm leading-relaxed text-black">
                            {report.description}
                          </p>
                        </div>

                        {/* Operational progress stepper */}
                        <div>
                          <p className="text-xs font-medium text-[#64748B]">
                            Operational status progress
                          </p>
                          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                            {REPORT_STATUS_OPTIONS.map((statusKey) => {
                              const meta = REPORT_STATUS_META[statusKey];
                              const reached = meta.step <= currentStep;
                              return (
                                <div
                                  key={statusKey}
                                  className="rounded-xl border border-[#E2E8F0] bg-white px-4 py-3"
                                >
                                  <div className="flex items-center gap-2">
                                    <span
                                      className="h-2 w-2 rounded-full"
                                      style={{
                                        backgroundColor: reached
                                          ? statusKey === "resolved"
                                            ? "#000000"
                                            : "#2391FF"
                                          : "#E2E8F0",
                                      }}
                                    />
                                    <span
                                      className={
                                        reached
                                          ? "text-xs font-semibold text-black"
                                          : "text-xs text-[#94A3B8]"
                                      }
                                    >
                                      {meta.label}
                                    </span>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        <div className="grid grid-cols-1 gap-4 text-xs sm:grid-cols-2">
                          <div className="rounded-xl border border-[#E2E8F0] bg-white p-4">
                            <span className="block text-[#64748B]">
                              Ward &amp; location note
                            </span>
                            <span className="mt-1.5 block font-medium leading-relaxed text-black">
                              {report.location.areaVerificationNote}
                            </span>
                          </div>
                          <div className="rounded-xl border border-[#E2E8F0] bg-white p-4">
                            <span className="block text-[#64748B]">
                              Capture source
                            </span>
                            <span className="mt-1.5 block font-medium text-black">
                              {report.location.source === "browser_gps"
                                ? "Phone / device location"
                                : "Manual map selection"}
                            </span>
                          </div>
                        </div>

                        {report.images.length > 0 && (
                          <div>
                            <p className="mb-2.5 text-xs font-medium text-[#64748B]">
                              Attached photograph
                            </p>
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={report.images[0].url}
                              alt="Uploaded evidence photograph"
                              className="max-h-72 rounded-xl border border-[#E2E8F0] object-cover"
                            />
                          </div>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </article>
            );
          })}
          </div>
          <Pagination
            currentPage={safePage}
            totalItems={filteredReports.length}
            pageSize={RESIDENT_PAGE_SIZE}
            onPageChange={handlePageChange}
          />
        </div>
      )}
    </PageMotion>
  );
}
