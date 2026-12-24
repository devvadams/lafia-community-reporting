import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/server/auth";
import { getDataMode } from "@/lib/server/config";
import {
  readLocalStore,
  writeLocalStore,
  getUploadsDir,
  hydrateCommunityReport,
} from "@/lib/server/local-store";
import { createSupabaseServerClient } from "@/lib/server/supabase";
import { submitReportSchema, validateImageFile } from "@/lib/validation";
import { isWithinLafiaStudyBoundary, UNVERIFIED_AREA_NOTE } from "@/lib/geo";
import { getWardById, suggestNearestWard } from "@/lib/wards";
import { detectPotentialDuplicates } from "@/lib/duplicates";
import type { ReportCategory } from "@/lib/types";

const EXT_BY_MIME: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  if (getDataMode() === "supabase") {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from("reports")
      .select(
        `
        id, reference_code, user_id, category, description, submitted_at, updated_at,
        review_decision, status, is_test_data,
        report_locations (latitude, longitude, source, accuracy_meters, within_study_boundary, administrative_area_id, ward_id, ward_source, area_verification_note),
        report_images (id, report_id, storage_path, original_filename, content_type, file_size_bytes, uploaded_at)
      `
      )
      .eq("user_id", user.id)
      .order("submitted_at", { ascending: false });

    if (error) {
      return NextResponse.json({ error: "Could not load reports." }, { status: 500 });
    }

    const reports = (data ?? []).map((row) => {
      const loc = Array.isArray(row.report_locations)
        ? row.report_locations[0]
        : row.report_locations;
      const ward = getWardById(loc?.ward_id);
      return {
        id: row.id,
        referenceCode: row.reference_code,
        userId: row.user_id,
        category: row.category,
        description: row.description,
        submittedAt: row.submitted_at,
        updatedAt: row.updated_at,
        reviewDecision: row.review_decision,
        status: row.status,
        isTestData: row.is_test_data,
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

    return NextResponse.json({ reports });
  }

  const store = readLocalStore();
  const reports = store.reports
    .filter((r) => r.userId === user.id)
    .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))
    .map((r) => hydrateCommunityReport(store, r, false));

  return NextResponse.json({ reports });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Please sign in to submit a report." }, { status: 401 });
  }

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json(
      { error: "Invalid form submission. Please retry." },
      { status: 400 }
    );
  }

  const rawLat = Number(formData.get("latitude"));
  const rawLng = Number(formData.get("longitude"));
  const rawAccuracy = formData.get("accuracyMeters");
  const accuracyMeters =
    rawAccuracy !== null && rawAccuracy !== "" && Number.isFinite(Number(rawAccuracy))
      ? Number(rawAccuracy)
      : null;

  const rawWardId = formData.get("wardId");
  const normalizedWardId =
    typeof rawWardId === "string" && rawWardId.trim() !== ""
      ? rawWardId.trim()
      : null;
  const rawWardSource = formData.get("wardSource");
  const parsedWardSource =
    rawWardSource === "auto_suggested" ||
    rawWardSource === "resident_selected" ||
    rawWardSource === "unassigned"
      ? rawWardSource
      : undefined;

  const parsed = submitReportSchema.safeParse({
    category: formData.get("category"),
    description: formData.get("description"),
    latitude: rawLat,
    longitude: rawLng,
    locationSource: formData.get("locationSource"),
    accuracyMeters,
    wardId: normalizedWardId,
    wardSource: parsedWardSource,
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Check required fields." },
      { status: 400 }
    );
  }

  const photoEntry = formData.get("photo");
  let photoFile: File | null = null;
  if (photoEntry instanceof File && photoEntry.size > 0) {
    const imgError = validateImageFile(photoEntry);
    if (imgError) {
      return NextResponse.json({ error: imgError }, { status: 400 });
    }
    photoFile = photoEntry;
  }

  const { category, description, latitude, longitude, locationSource } =
    parsed.data;
  const withinStudyBoundary = isWithinLafiaStudyBoundary(latitude, longitude);
  const nowIso = new Date().toISOString();

  // Resolve ward: prefer resident selection, otherwise best-effort proximity
  // suggestion when inside Lafia extent (explicitly marked unverified boundary).
  const chosenWard =
    getWardById(parsed.data.wardId) ??
    (withinStudyBoundary ? suggestNearestWard(latitude, longitude) : null);
  const wardSource = chosenWard
    ? parsed.data.wardId
      ? (parsed.data.wardSource ?? "resident_selected")
      : "auto_suggested"
    : "unassigned";
  const areaVerificationNote = !withinStudyBoundary
    ? chosenWard
      ? `${chosenWard.label} (resident selected) — coordinates outside approximate Lafia LGA extent`
      : "Coordinates fall outside the approximate Lafia LGA study extent"
    : chosenWard
      ? wardSource === "resident_selected"
        ? `${chosenWard.label} — selected by resident (unverified polygon boundary)`
        : `${chosenWard.label} — approximate suggestion from coordinates (unverified polygon boundary)`
      : UNVERIFIED_AREA_NOTE;

  if (getDataMode() === "supabase") {
    const supabase = await createSupabaseServerClient();
    const referenceCode = `LFA-${new Date().getFullYear()}-${crypto
      .randomInt(1000, 9999)
      .toString()}`;

    const { data: inserted, error: reportError } = await supabase
      .from("reports")
      .insert({
        reference_code: referenceCode,
        user_id: user.id,
        category,
        description,
        review_decision: "pending_review",
        status: "submitted",
        submitted_at: nowIso,
      })
      .select("id, reference_code")
      .single();

    if (reportError || !inserted) {
      return NextResponse.json(
        { error: "Unable to save report. Please try again." },
        { status: 500 }
      );
    }

    const { error: locError } = await supabase.from("report_locations").insert({
      report_id: inserted.id,
      location: `POINT(${longitude} ${latitude})`,
      latitude,
      longitude,
      source: locationSource,
      accuracy_meters: accuracyMeters ?? null,
      within_study_boundary: withinStudyBoundary,
      ward_id: chosenWard?.id ?? null,
      ward_source: wardSource,
      area_verification_note: areaVerificationNote,
    });

    if (locError) {
      console.error("Supabase report_locations insert failed:", locError);
      return NextResponse.json(
        { error: "Unable to store report coordinates. Please try again." },
        { status: 500 }
      );
    }

    let photoWarning: string | null = null;
    if (photoFile) {
      const ext = EXT_BY_MIME[photoFile.type] ?? ".jpg";
      const storagePath = `${user.id}/${inserted.id}-${Date.now()}${ext}`;
      const bytes = await photoFile.arrayBuffer();
      const { error: uploadErr } = await supabase.storage
        .from("report-images")
        .upload(storagePath, bytes, { contentType: photoFile.type });

      if (uploadErr) {
        console.error("Supabase storage upload failed:", uploadErr);
        photoWarning = "Report saved, but the optional photograph could not be uploaded.";
      } else {
        const { error: imgMetaErr } = await supabase.from("report_images").insert({
          report_id: inserted.id,
          storage_path: storagePath,
          original_filename: photoFile.name
            .replace(/[^\w.\- ]/g, "_")
            .slice(0, 120),
          content_type: photoFile.type,
          file_size_bytes: photoFile.size,
        });
        if (imgMetaErr) {
          console.error("Supabase report_images insert failed:", imgMetaErr);
          photoWarning = "Report saved, but photograph metadata could not be recorded.";
        }
      }
    }

    // Advisory duplicate scan via SECURITY DEFINER PostGIS RPC (never deletes or rejects)
    const { error: dupErr } = await supabase.rpc("flag_potential_duplicates", {
      p_report_id: inserted.id,
    });
    if (dupErr) {
      console.error("Supabase advisory duplicate check failed:", dupErr);
    }

    return NextResponse.json(
      {
        id: inserted.id,
        referenceCode: inserted.reference_code,
        withinStudyBoundary,
        ...(photoWarning ? { warning: photoWarning } : {}),
      },
      { status: 201 }
    );
  }

  // Local prototype store
  const store = readLocalStore();
  store.sequenceCounter += 1;
  const id = `rpt-${crypto.randomUUID().slice(0, 8)}`;
  const referenceCode = `LFA-${new Date().getFullYear()}-${String(
    store.sequenceCounter
  ).padStart(4, "0")}`;

  const newReport = {
    id,
    referenceCode,
    userId: user.id,
    category: category as ReportCategory,
    description,
    submittedAt: nowIso,
    updatedAt: nowIso,
    reviewDecision: "pending_review" as const,
    status: "submitted" as const,
    isTestData: false,
    location: {
      latitude,
      longitude,
      source: locationSource,
      accuracyMeters: accuracyMeters ?? null,
      withinStudyBoundary,
      administrativeAreaId: chosenWard?.id ?? null,
      wardSource,
      areaVerificationNote,
    },
  };

  store.reports.push(newReport);

  store.statusHistory.push({
    id: `sh-${crypto.randomUUID().slice(0, 8)}`,
    reportId: id,
    previousStatus: null,
    newStatus: "submitted",
    changedBy: user.id,
    note: "Report submitted by resident.",
    changedAt: nowIso,
  });

  if (photoFile) {
    const ext = EXT_BY_MIME[photoFile.type] ?? ".jpg";
    const safeName = `${id}-${crypto.randomUUID().slice(0, 8)}${ext}`;
    const targetPath = path.join(getUploadsDir(), safeName);
    const buf = Buffer.from(await photoFile.arrayBuffer());
    fs.writeFileSync(targetPath, buf);

    store.images.push({
      id: `img-${crypto.randomUUID().slice(0, 8)}`,
      reportId: id,
      storagePath: safeName,
      originalFilename: photoFile.name.replace(/[^\w.\- ]/g, "_").slice(0, 120),
      contentType: photoFile.type as "image/jpeg" | "image/png" | "image/webp",
      fileSizeBytes: photoFile.size,
      uploadedAt: nowIso,
    });
  }

  // Advisory duplicate check (never auto-deletes or auto-rejects)
  const existingCandidates = store.reports
    .filter((r) => r.id !== id)
    .map((r) => ({
      id: r.id,
      referenceCode: r.referenceCode,
      category: r.category,
      description: r.description,
      submittedAt: r.submittedAt,
      latitude: r.location.latitude,
      longitude: r.location.longitude,
      reviewDecision: r.reviewDecision,
    }));

  const matches = detectPotentialDuplicates(
    {
      id,
      referenceCode,
      category: category as ReportCategory,
      description,
      submittedAt: nowIso,
      latitude,
      longitude,
      reviewDecision: "pending_review",
    },
    existingCandidates
  );

  for (const match of matches) {
    store.duplicateFlags.push({
      id: `dup-${crypto.randomUUID().slice(0, 8)}`,
      reportId: id,
      matchedReportId: match.matchedReportId,
      distanceMeters: match.distanceMeters,
      hoursApart: match.hoursApart,
      textSimilarity: match.textSimilarity,
      reason: match.reason,
      createdAt: nowIso,
    });
  }

  writeLocalStore(store);

  return NextResponse.json(
    {
      report: hydrateCommunityReport(store, newReport, false),
      withinStudyBoundary,
    },
    { status: 201 }
  );
}
