import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser, isAdminRole } from "@/lib/server/auth";
import { getDataMode } from "@/lib/server/config";
import {
  readLocalStore,
  hydrateAdminDetail,
} from "@/lib/server/local-store";
import { createSupabaseServerClient } from "@/lib/server/supabase";
import { UNVERIFIED_AREA_NOTE } from "@/lib/geo";
import { getWardById } from "@/lib/wards";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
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

  const { id } = await context.params;

  if (getDataMode() === "supabase") {
    const supabase = await createSupabaseServerClient();
    const { data: report, error } = await supabase
      .from("reports")
      .select(
        `
        id, reference_code, user_id, category, description, submitted_at, updated_at,
        review_decision, status, is_test_data,
        profiles!reports_user_id_fkey (display_name, email),
        report_locations (latitude, longitude, source, accuracy_meters, within_study_boundary, administrative_area_id, ward_id, ward_source, area_verification_note),
        report_images (id, report_id, storage_path, original_filename, content_type, file_size_bytes, uploaded_at)
      `
      )
      .eq("id", id)
      .single();

    if (error || !report) {
      return NextResponse.json({ error: "Report not found." }, { status: 404 });
    }

    const [{ data: reviews }, { data: history }, { data: flags }] =
      await Promise.all([
        supabase
          .from("report_reviews")
          .select("id, report_id, reviewer_id, decision, note, reviewed_at, profiles(display_name)")
          .eq("report_id", id)
          .order("reviewed_at", { ascending: false }),
        supabase
          .from("report_status_history")
          .select("id, report_id, previous_status, new_status, changed_by, note, changed_at, profiles(display_name)")
          .eq("report_id", id)
          .order("changed_at", { ascending: false }),
        supabase
          .from("duplicate_flags")
          .select(
            "id, report_id, matched_report_id, distance_meters, hours_apart, text_similarity, reason, created_at, matched:reports!duplicate_flags_matched_report_id_fkey(reference_code, category, description, submitted_at)"
          )
          .eq("report_id", id),
      ]);

    const loc = Array.isArray(report.report_locations)
      ? report.report_locations[0]
      : report.report_locations;
    const prof = Array.isArray(report.profiles) ? report.profiles[0] : report.profiles;
    const ward = getWardById(loc?.ward_id);

    return NextResponse.json({
      report: {
        id: report.id,
        referenceCode: report.reference_code,
        userId: report.user_id,
        reporterDisplayName: prof?.display_name ?? "Resident",
        reporterEmail: prof?.email,
        category: report.category,
        description: report.description,
        submittedAt: report.submitted_at,
        updatedAt: report.updated_at,
        reviewDecision: report.review_decision,
        status: report.status,
        isTestData: report.is_test_data,
        duplicateCount: (flags ?? []).length,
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
        images: (report.report_images ?? []).map((img: {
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
        reviews: (reviews ?? []).map((r) => {
          const rp = Array.isArray(r.profiles) ? r.profiles[0] : r.profiles;
          return {
            id: r.id,
            reportId: r.report_id,
            reviewerId: r.reviewer_id,
            reviewerName: rp?.display_name ?? "Administrator",
            decision: r.decision,
            note: r.note,
            reviewedAt: r.reviewed_at,
          };
        }),
        statusHistory: (history ?? []).map((h) => {
          const hp = Array.isArray(h.profiles) ? h.profiles[0] : h.profiles;
          return {
            id: h.id,
            reportId: h.report_id,
            previousStatus: h.previous_status,
            newStatus: h.new_status,
            changedBy: h.changed_by,
            changedByName: hp?.display_name ?? "System",
            note: h.note,
            changedAt: h.changed_at,
          };
        }),
        duplicateFlags: (flags ?? []).map((f) => {
          const m = Array.isArray(f.matched) ? f.matched[0] : f.matched;
          return {
            id: f.id,
            reportId: f.report_id,
            matchedReportId: f.matched_report_id,
            matchedReferenceCode: m?.reference_code ?? f.matched_report_id,
            matchedCategory: m?.category ?? report.category,
            matchedDescription: m?.description ?? "",
            matchedSubmittedAt: m?.submitted_at ?? f.created_at,
            distanceMeters: f.distance_meters,
            hoursApart: f.hours_apart,
            textSimilarity: f.text_similarity,
            reason: f.reason,
            createdAt: f.created_at,
          };
        }),
      },
    });
  }

  const store = readLocalStore();
  const report = store.reports.find((r) => r.id === id);
  if (!report) {
    return NextResponse.json({ error: "Report not found." }, { status: 404 });
  }

  return NextResponse.json({
    report: hydrateAdminDetail(store, report),
  });
}
