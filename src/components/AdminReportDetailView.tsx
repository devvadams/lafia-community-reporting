"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  ArrowLeft,
  AlertTriangle,
  Loader2,
  MapPin,
  Clock,
  Check,
  ExternalLink,
} from "lucide-react";
import { toast } from "sonner";
import {
  REVIEW_DECISION_META,
  REVIEW_DECISION_OPTIONS,
  REPORT_STATUS_META,
  REPORT_STATUS_OPTIONS,
  type AdminReportDetail,
  type ReviewDecision,
  type ReportStatus,
} from "@/lib/types";
import { formatCoordinates, formatDateTime } from "@/lib/utils";
import { CategoryBadge, ReviewDecisionBadge, StatusBadge } from "./Badges";
import { PageMotion } from "./BrandAndMotion";

const LocationPickerMap = dynamic(() => import("./LocationPickerMap"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[260px] w-full items-center justify-center rounded-xl border border-[#E2E8F0] bg-[#F6F8FB] text-xs text-[#64748B]">
      Loading map...
    </div>
  ),
});

export function AdminReportDetailView({ reportId }: { reportId: string }) {
  const [report, setReport] = useState<AdminReportDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [decision, setDecision] = useState<ReviewDecision>("pending_review");
  const [reviewNote, setReviewNote] = useState("");
  const [savingReview, setSavingReview] = useState(false);

  const [status, setStatus] = useState<ReportStatus>("submitted");
  const [statusNote, setStatusNote] = useState("");
  const [savingStatus, setSavingStatus] = useState(false);

  const fetchDetail = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/reports/${reportId}`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Report could not be loaded.");
        return;
      }
      setReport(data.report);
      setDecision(data.report.reviewDecision);
      setStatus(data.report.status);
    } catch {
      setError("Network error while loading report.");
    } finally {
      setLoading(false);
    }
  }, [reportId]);

  useEffect(() => {
    fetchDetail();
  }, [fetchDetail]);

  const handleSaveReview = async (e: FormEvent) => {
    e.preventDefault();
    setSavingReview(true);
    try {
      const res = await fetch(`/api/admin/reports/${reportId}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decision, note: reviewNote }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "Could not save review decision.");
        return;
      }
      if (data.report) {
        setReport(data.report);
      } else {
        await fetchDetail();
      }
      setReviewNote("");
      toast.success(
        `Review decision saved as "${REVIEW_DECISION_META[decision].label}".`
      );
    } catch {
      toast.error("Network error while saving review.");
    } finally {
      setSavingReview(false);
    }
  };

  const handleSaveStatus = async (e: FormEvent) => {
    e.preventDefault();
    setSavingStatus(true);
    try {
      const res = await fetch(`/api/admin/reports/${reportId}/status`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, note: statusNote }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "Could not update report status.");
        return;
      }
      if (data.report) {
        setReport(data.report);
      } else {
        await fetchDetail();
      }
      setStatusNote("");
      toast.success(
        `Operational status updated to "${REPORT_STATUS_META[status].label}".`
      );
    } catch {
      toast.error("Network error while updating status.");
    } finally {
      setSavingStatus(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto flex max-w-5xl items-center justify-center px-4 py-24 text-sm text-[#64748B]">
        <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#2391FF]" />
        Loading report details...
      </div>
    );
  }

  if (error || !report) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <p className="text-base font-semibold text-black">
          {error ?? "Report not found."}
        </p>
        <Link
          href="/admin"
          className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-[#2391FF] px-4 py-2 text-sm font-medium text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to dashboard
        </Link>
      </div>
    );
  }

  return (
    <PageMotion className="mx-auto max-w-6xl px-5 py-12 sm:px-8 sm:py-14 lg:px-10">
      <Link
        href="/admin"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#475569] transition-colors hover:text-black"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to report queue
      </Link>

      {/* Top header */}
      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-semibold tabular-nums tracking-tight text-black">
              {report.referenceCode}
            </h1>
            <CategoryBadge category={report.category} />
            {report.isTestData && (
              <span className="rounded-full border border-[#E2E8F0] bg-[#F6F8FB] px-2.5 py-0.5 text-[11px] text-[#64748B]">
                Controlled test data
              </span>
            )}
          </div>
          <p className="mt-1.5 text-xs text-[#64748B]">
            Submitted {formatDateTime(report.submittedAt)}
            {report.reporterDisplayName
              ? ` by ${report.reporterDisplayName}`
              : ""}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <ReviewDecisionBadge decision={report.reviewDecision} />
          <StatusBadge status={report.status} />
        </div>
      </div>

      {/* Advisory Possible Duplicate Flags (PRD FR-20 & Section 7.4) */}
      {report.duplicateFlags.length > 0 && (
        <div className="mt-6 rounded-2xl border border-[#FCA5A5] bg-[#FDECEC]/60 p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#E00000]" />
            <div className="flex-1">
              <h2 className="text-sm font-semibold text-[#E00000]">
                Possible duplicate flagged for human review
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[#475569]">
                This advisory check compares category, distance, submission
                time, and description keywords. It never automatically deletes
                or rejects a report.
              </p>

              <div className="mt-4 space-y-3">
                {report.duplicateFlags.map((flag) => (
                  <div
                    key={flag.id}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-[#FCA5A5]/60 bg-white p-4 sm:flex-row sm:items-center"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-semibold tabular-nums text-black">
                          {flag.matchedReferenceCode}
                        </span>
                        <span className="text-[#64748B]">
                          {formatDateTime(flag.matchedSubmittedAt)}
                        </span>
                      </div>
                      <p className="text-xs text-[#475569]">{flag.reason}</p>
                      <p className="line-clamp-2 text-xs text-[#64748B]">
                        &ldquo;{flag.matchedDescription}&rdquo;
                      </p>
                    </div>
                    <Link
                      href={`/admin/reports/${flag.matchedReportId}`}
                      className="shrink-0 rounded-lg border border-[#E2E8F0] px-3 py-1.5 text-xs font-medium text-black hover:border-[#2391FF] hover:text-[#2391FF]"
                    >
                      Inspect match
                    </Link>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main two-column workspace */}
      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left column: details, photo, map, history */}
        <div className="space-y-6 lg:col-span-7">
          <section className="rounded-2xl border border-[#E2E8F0] bg-white p-6">
            <h2 className="text-sm font-semibold text-black">Description</h2>
            <p className="mt-3 text-sm leading-relaxed text-[#1E293B]">
              {report.description}
            </p>
          </section>

          <section className="rounded-2xl border border-[#E2E8F0] bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-sm font-semibold text-black">
                Stored geographic location
              </h2>
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-1 text-xs font-medium tabular-nums text-[#047857] dark:text-emerald-400">
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                  {formatCoordinates(
                    report.location.latitude,
                    report.location.longitude
                  )}
                </span>
                <a
                  href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
                    `${report.location.latitude},${report.location.longitude}`
                  )}&travelmode=driving`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-[#ECFDF5] px-3 py-1.5 text-xs font-semibold text-[#047857] transition-colors hover:bg-emerald-100 dark:border-emerald-500/35 dark:bg-emerald-500/15 dark:text-emerald-300 dark:hover:bg-emerald-500/25"
                >
                  Open in Google Maps
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
            </div>

            <div className="mt-4">
              <LocationPickerMap
                latitude={report.location.latitude}
                longitude={report.location.longitude}
                onSelect={() => {}}
                readonly
                heightClass="h-[260px]"
              />
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3.5 text-xs sm:grid-cols-3">
              <div className="rounded-xl bg-[#F6F8FB] p-4">
                <span className="block text-[#64748B]">Ward</span>
                <span className="mt-1 block font-medium text-black">
                  {report.location.administrativeAreaName ?? "Unassigned"}
                </span>
              </div>
              <div className="rounded-xl bg-[#F6F8FB] p-4">
                <span className="block text-[#64748B]">Capture method</span>
                <span className="mt-1 block font-medium text-black">
                  {report.location.source === "browser_gps"
                    ? `Device GPS${
                        report.location.accuracyMeters
                          ? ` (±${Math.round(report.location.accuracyMeters)} m)`
                          : ""
                      }`
                    : "Manual map selection"}
                </span>
              </div>
              <div className="rounded-xl bg-[#F6F8FB] p-4">
                <span className="block text-[#64748B]">Study extent check</span>
                <span
                  className={`mt-1 block font-medium ${
                    report.location.withinStudyBoundary
                      ? "text-[#2391FF]"
                      : "text-[#E00000]"
                  }`}
                >
                  {report.location.withinStudyBoundary
                    ? "Inside approximate Lafia extent"
                    : "Outside approximate Lafia extent"}
                </span>
              </div>
            </div>
            <p className="mt-3 text-[11px] text-[#64748B]">
              {report.location.areaVerificationNote}
            </p>
          </section>

          {report.images.length > 0 && (
            <section className="rounded-2xl border border-[#E2E8F0] bg-white p-6">
              <h2 className="text-sm font-semibold text-black">
                Attached photograph
              </h2>
              <div className="mt-4 overflow-hidden rounded-xl border border-[#E2E8F0]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={report.images[0].url}
                  alt={report.images[0].originalFilename}
                  className="max-h-96 w-full object-cover"
                />
              </div>
              <p className="mt-2 text-xs text-[#64748B]">
                {report.images[0].originalFilename} (
                {(report.images[0].fileSizeBytes / 1024).toFixed(0)} KB)
              </p>
            </section>
          )}

          {/* Separate Audit Trails */}
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
              <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                <Clock className="h-3.5 w-3.5" />
                Review audit log
              </h3>
              {report.reviews.length === 0 ? (
                <p className="mt-4 text-xs text-[#94A3B8]">
                  No review decisions recorded yet.
                </p>
              ) : (
                <ul className="mt-4 space-y-3">
                  {report.reviews.map((rv) => (
                    <li
                      key={rv.id}
                      className="rounded-xl bg-[#F6F8FB] p-3 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <ReviewDecisionBadge decision={rv.decision} />
                      </div>
                      <p className="mt-1.5 text-[11px] text-[#64748B]">
                        {rv.reviewerName} · {formatDateTime(rv.reviewedAt)}
                      </p>
                      {rv.note && (
                        <p className="mt-1 text-[#334155]">{rv.note}</p>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
              <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                <Clock className="h-3.5 w-3.5" />
                Status history
              </h3>
              <ul className="mt-4 space-y-3">
                {report.statusHistory.map((sh) => (
                  <li
                    key={sh.id}
                    className="rounded-xl bg-[#F6F8FB] p-3 text-xs"
                  >
                    <StatusBadge status={sh.newStatus} />
                    <p className="mt-1.5 text-[11px] text-[#64748B]">
                      {sh.changedByName} · {formatDateTime(sh.changedAt)}
                    </p>
                    {sh.note && (
                      <p className="mt-1 text-[#334155]">{sh.note}</p>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </div>

        {/* Right column: separate Review Decision & Status forms */}
        <div className="space-y-6 lg:col-span-5">
          {/* 1. Review Decision */}
          <form
            onSubmit={handleSaveReview}
            className="rounded-2xl border border-[#E2E8F0] bg-white p-6"
          >
            <h2 className="text-base font-semibold text-black">
              Review decision
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
              Determines whether the submission is accepted for the descriptive
              heatmap. Only <strong className="font-medium text-black">Valid</strong>{" "}
              reports appear in the primary density layer.
            </p>

            <div className="mt-4 space-y-2">
              {REVIEW_DECISION_OPTIONS.map((opt) => {
                const meta = REVIEW_DECISION_META[opt];
                const selected = decision === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setDecision(opt)}
                    className={`flex w-full items-start justify-between rounded-xl border p-3.5 text-left transition-colors ${
                      selected
                        ? opt === "rejected"
                          ? "border-[#E00000] bg-[#FDECEC]/60"
                          : "border-[#2391FF] bg-[#EBF5FF]/60"
                        : "border-[#E2E8F0] bg-white hover:bg-[#F6F8FB]"
                    }`}
                  >
                    <div>
                      <span className="block text-xs font-semibold text-black">
                        {meta.label}
                      </span>
                      <span className="mt-0.5 block text-[11px] text-[#64748B]">
                        {meta.description}
                      </span>
                    </div>
                    {selected && (
                      <Check
                        className={`mt-0.5 h-4 w-4 shrink-0 ${
                          opt === "rejected" ? "text-[#E00000]" : "text-[#2391FF]"
                        }`}
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <textarea
              rows={2}
              value={reviewNote}
              onChange={(e) => setReviewNote(e.target.value)}
              placeholder="Optional reviewer note..."
              className="mt-4 w-full rounded-xl border border-[#E2E8F0] px-3.5 py-2.5 text-xs text-black placeholder:text-[#94A3B8] focus:border-[#2391FF] focus:outline-none"
            />

            <button
              type="submit"
              disabled={savingReview}
              className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#2391FF] px-4 py-2.5 text-xs font-medium text-white transition-colors hover:bg-[#1A7FE6] disabled:opacity-60"
            >
              {savingReview && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Save review decision
            </button>
          </form>

          {/* 2. Operational Status */}
          <form
            onSubmit={handleSaveStatus}
            className="rounded-2xl border border-[#E2E8F0] bg-white p-6"
          >
            <h2 className="text-base font-semibold text-black">
              Operational status
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
              Tracks administrative progress separately from the review
              decision. Changes are visible to the submitting resident.
            </p>

            <div className="mt-4 grid grid-cols-2 gap-2">
              {REPORT_STATUS_OPTIONS.map((opt) => {
                const meta = REPORT_STATUS_META[opt];
                const selected = status === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setStatus(opt)}
                    className={`rounded-xl border px-3 py-2.5 text-xs font-medium transition-colors ${
                      selected
                        ? opt === "resolved"
                          ? "border-black bg-black text-white"
                          : "border-[#2391FF] bg-[#EBF5FF] text-[#2391FF]"
                        : "border-[#E2E8F0] bg-white text-[#334155] hover:bg-[#F6F8FB]"
                    }`}
                  >
                    {meta.label}
                  </button>
                );
              })}
            </div>

            <textarea
              rows={2}
              value={statusNote}
              onChange={(e) => setStatusNote(e.target.value)}
              placeholder="Optional status update note..."
              className="mt-4 w-full rounded-xl border border-[#E2E8F0] px-3.5 py-2.5 text-xs text-black placeholder:text-[#94A3B8] focus:border-[#2391FF] focus:outline-none"
            />

            <button
              type="submit"
              disabled={savingStatus}
              className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-black px-4 py-2.5 text-xs font-medium text-white transition-colors hover:bg-[#1E293B] disabled:opacity-60"
            >
              {savingStatus && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Update status
            </button>
          </form>
        </div>
      </div>
    </PageMotion>
  );
}
