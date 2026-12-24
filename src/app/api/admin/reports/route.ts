import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser, isAdminRole } from "@/lib/server/auth";
import { getDataMode } from "@/lib/server/config";
import {
  readLocalStore,
  hydrateCommunityReport,
  computeDashboardSummary,
} from "@/lib/server/local-store";
import { createSupabaseServerClient } from "@/lib/server/supabase";
import { UNVERIFIED_AREA_NOTE } from "@/lib/geo";
import { getWardById } from "@/lib/wards";
import type { ReportCategory, ReportStatus } from "@/lib/types";

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  if (!isAdminRole(user)) {
    return NextResponse.json(
      { error: "Administrator access required." },
      { status: 403 }
    );
  }

  const sp = req.nextUrl.searchParams;
  const category = sp.get("category");
  const decision = sp.get("decision");
  const status = sp.get("status");
  const wardId = sp.get("wardId");
  const dateFrom = sp.get("dateFrom");
  const dateTo = sp.get("dateTo");
  const flaggedOnly = sp.get("flaggedOnly") === "true";
  const query = (sp.get("q") ?? "").trim().toLowerCase();

  if (getDataMode() === "supabase") {
    const supabase = await createSupabaseServerClient();
    let dbQuery = supabase
      .from("reports")
      .select(
        `
        id, reference_code, user_id, category, description, submitted_at, updated_at,
        review_decision, status, is_test_data,
        profiles!reports_user_id_fkey (display_name, email),
        report_locations (latitude, longitude, source, accuracy_meters, within_study_boundary, administrative_area_id, ward_id, ward_source, area_verification_note),
        report_images (id, report_id, storage_path, original_filename, content_type, file_size_bytes, uploaded_at),
        duplicate_flags!duplicate_flags_report_id_fkey (id)
      `
      )
      .order("submitted_at", { ascending: false });

    if (category && category !== "all") dbQuery = dbQuery.eq("category", category);
    if (decision && decision !== "all") dbQuery = dbQuery.eq("review_decision", decision);
    if (status && status !== "all") dbQuery = dbQuery.eq("status", status);
    if (dateFrom) dbQuery = dbQuery.gte("submitted_at", dateFrom);
    if (dateTo) dbQuery = dbQuery.lte("submitted_at", `${dateTo}T23:59:59.999Z`);

    const { data, error } = await dbQuery;
    if (error) {
      return NextResponse.json({ error: "Could not load reports." }, { status: 500 });
    }

    const mapped = (data ?? []).map((row) => {
      const loc = Array.isArray(row.report_locations)
        ? row.report_locations[0]
        : row.report_locations;
      const prof = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles;
      const dups = Array.isArray(row.duplicate_flags) ? row.duplicate_flags : [];
      const ward = getWardById(loc?.ward_id);

      return {
        id: row.id,
        referenceCode: row.reference_code,
        userId: row.user_id,
        reporterDisplayName: prof?.display_name ?? "Resident",
        reporterEmail: prof?.email,
        category: row.category as ReportCategory,
        description: row.description,
        submittedAt: row.submitted_at,
        updatedAt: row.updated_at,
        reviewDecision: row.review_decision,
        status: row.status as ReportStatus,
        isTestData: row.is_test_data,
        duplicateCount: dups.length,
        location: {
          latitude: loc?.latitude ?? 0,
          longitude: loc?.longitude ?? 0,
          source: loc?.source ?? "manual_map",
          accuracyMeters: loc?.accuracy_meters ?? null,
          withinStudyBoundary: loc?.within_study_boundary ?? false,
          administrativeAreaId: loc?.ward_id ?? loc?.administrative_area_id ?? null,
          administrativeAreaName: ward?.label ?? null,
          wardSource: loc?.ward_source ?? "unassigned",
          areaVerificationNote: loc?.area_verification_note ?? UNVERIFIED_AREA_NOTE,
        },
        images: (row.report_images ?? []).map((img: {
          id: string;
          report_id: string;
          storage_path: string;
          original_filename: string;
          content_type: "image/jpeg" | "image/png" | "image/webp";
          file_size_bytes: number;
          uploaded_at: string;
        }) => ({
          id: img.id,
          reportId: img.report_id,
          storagePath: img.storage_path,
          originalFilename: img.original_filename,
          contentType: img.content_type,
          fileSizeBytes: img.file_size_bytes,
          uploadedAt: img.uploaded_at,
          url: `/api/uploads/${img.id}`,
        })),
      };
    });

    const filtered = mapped.filter((r) => {
      if (wardId && wardId !== "all") {
        if (wardId === "unassigned") {
          if (r.location.administrativeAreaId) return false;
        } else if (r.location.administrativeAreaId !== wardId) {
          return false;
        }
      }
      if (flaggedOnly && r.duplicateCount === 0) return false;
      if (
        query &&
        !r.referenceCode.toLowerCase().includes(query) &&
        !r.description.toLowerCase().includes(query)
      ) {
        return false;
      }
      return true;
    });

    const byCategory: Record<ReportCategory, number> = {
      infrastructure: 0,
      flooding: 0,
      security: 0,
      public_health: 0,
    };
    const byStatus: Record<ReportStatus, number> = {
      submitted: 0,
      acknowledged: 0,
      in_progress: 0,
      resolved: 0,
    };

    for (const r of mapped) {
      byCategory[r.category] += 1;
      byStatus[r.status] += 1;
    }

    return NextResponse.json({
      reports: filtered,
      summary: {
        total: mapped.length,
        pendingReview: mapped.filter((r) => r.reviewDecision === "pending_review").length,
        valid: mapped.filter((r) => r.reviewDecision === "valid").length,
        duplicate: mapped.filter((r) => r.reviewDecision === "duplicate").length,
        rejected: mapped.filter((r) => r.reviewDecision === "rejected").length,
        flaggedPossibleDuplicates: mapped.filter(
          (r) => r.reviewDecision === "pending_review" && r.duplicateCount > 0
        ).length,
        byCategory,
        byStatus,
      },
    });
  }

  // Local prototype store
  const store = readLocalStore();
  const flaggedSet = new Set(store.duplicateFlags.map((f) => f.reportId));
  const fromMs = dateFrom ? new Date(dateFrom).getTime() : null;
  const toMs = dateTo ? new Date(`${dateTo}T23:59:59.999Z`).getTime() : null;

  const filtered = store.reports
    .filter((r) => {
      if (category && category !== "all" && r.category !== category) return false;
      if (decision && decision !== "all" && r.reviewDecision !== decision) return false;
      if (status && status !== "all" && r.status !== status) return false;
      if (wardId && wardId !== "all") {
        if (wardId === "unassigned") {
          if (r.location.administrativeAreaId) return false;
        } else if (r.location.administrativeAreaId !== wardId) {
          return false;
        }
      }
      if (flaggedOnly && !flaggedSet.has(r.id)) return false;

      const subMs = new Date(r.submittedAt).getTime();
      if (fromMs !== null && Number.isFinite(fromMs) && subMs < fromMs) return false;
      if (toMs !== null && Number.isFinite(toMs) && subMs > toMs) return false;

      if (
        query &&
        !r.referenceCode.toLowerCase().includes(query) &&
        !r.description.toLowerCase().includes(query)
      ) {
        return false;
      }

      return true;
    })
    .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))
    .map((r) => hydrateCommunityReport(store, r, true));

  return NextResponse.json({
    reports: filtered,
    summary: computeDashboardSummary(store),
  });
}
