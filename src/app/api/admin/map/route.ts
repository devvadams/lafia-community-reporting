import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser, isAdminRole } from "@/lib/server/auth";
import { getDataMode } from "@/lib/server/config";
import { readLocalStore, queryMapPoints } from "@/lib/server/local-store";
import { createSupabaseServerClient } from "@/lib/server/supabase";
import { UNVERIFIED_AREA_NOTE } from "@/lib/geo";
import { getWardById } from "@/lib/wards";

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
  const wardId = sp.get("wardId");
  const dateFrom = sp.get("dateFrom");
  const dateTo = sp.get("dateTo");
  const includePending = sp.get("includePending") === "true";

  if (getDataMode() === "supabase") {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.rpc("get_eligible_map_reports", {
      p_category: category && category !== "all" ? category : null,
      p_date_from: dateFrom ? new Date(dateFrom).toISOString() : null,
      p_date_to: dateTo ? new Date(`${dateTo}T23:59:59.999Z`).toISOString() : null,
      p_area_id: null,
      p_include_pending: includePending,
      p_ward_id: wardId && wardId !== "all" ? wardId : null,
    });

    if (error) {
      return NextResponse.json({ error: "Could not load map points." }, { status: 500 });
    }

    const points = (data ?? []).map((row: {
      id: string;
      reference_code: string;
      category: string;
      description: string;
      submitted_at: string;
      review_decision: string;
      status: string;
      latitude: number;
      longitude: number;
      within_study_boundary: boolean;
      administrative_area_id: string | null;
      area_name: string | null;
      ward_id: string | null;
      ward_source: string | null;
      area_verification_note: string | null;
      is_test_data: boolean;
    }) => {
      const ward = getWardById(row.ward_id);
      return {
        id: row.id,
        referenceCode: row.reference_code,
        category: row.category,
        description: row.description,
        submittedAt: row.submitted_at,
        reviewDecision: row.review_decision,
        status: row.status,
        latitude: row.latitude,
        longitude: row.longitude,
        withinStudyBoundary: row.within_study_boundary,
        administrativeAreaId: row.ward_id ?? row.administrative_area_id,
        administrativeAreaName: ward?.label ?? row.area_name ?? null,
        areaVerificationNote:
          row.area_verification_note ?? row.area_name ?? UNVERIFIED_AREA_NOTE,
        isTestData: row.is_test_data,
      };
    });

    return NextResponse.json({
      points,
      refreshedAt: new Date().toISOString(),
    });
  }

  const store = readLocalStore();
  const points = queryMapPoints(store, {
    category,
    wardId,
    dateFrom,
    dateTo,
    includePending,
  });

  return NextResponse.json({
    points,
    refreshedAt: new Date().toISOString(),
  });
}
