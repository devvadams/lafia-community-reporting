import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser, isAdminRole } from "@/lib/server/auth";
import { getDataMode } from "@/lib/server/config";
import {
  readLocalStore,
  hydrateCommunityReport,
} from "@/lib/server/local-store";
import { UNVERIFIED_AREA_NOTE } from "@/lib/geo";
import { getWardById } from "@/lib/wards";
import { createSupabaseServerClient } from "@/lib/server/supabase";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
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
        report_locations (latitude, longitude, source, accuracy_meters, within_study_boundary, administrative_area_id, ward_id, ward_source, area_verification_note),
        report_images (id, report_id, storage_path, original_filename, content_type, file_size_bytes, uploaded_at)
      `
      )
      .eq("id", id)
      .single();

    if (error || !report) {
      return NextResponse.json({ error: "Report not found." }, { status: 404 });
    }
    if (report.user_id !== user.id && !isAdminRole(user)) {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }

    const loc = Array.isArray(report.report_locations)
      ? report.report_locations[0]
      : report.report_locations;
    const ward = getWardById(loc?.ward_id);

    return NextResponse.json({
      report: {
        id: report.id,
        referenceCode: report.reference_code,
        userId: report.user_id,
        category: report.category,
        description: report.description,
        submittedAt: report.submitted_at,
        updatedAt: report.updated_at,
        reviewDecision: report.review_decision,
        status: report.status,
        isTestData: report.is_test_data,
        duplicateCount: 0,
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
      },
    });
  }

  const store = readLocalStore();
  const report = store.reports.find((r) => r.id === id);
  if (!report) {
    return NextResponse.json({ error: "Report not found." }, { status: 404 });
  }
  if (report.userId !== user.id && !isAdminRole(user)) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  return NextResponse.json({
    report: hydrateCommunityReport(store, report, isAdminRole(user)),
  });
}
