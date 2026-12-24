import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser, isAdminRole } from "@/lib/server/auth";
import { getDataMode } from "@/lib/server/config";
import {
  readLocalStore,
  writeLocalStore,
  hydrateAdminDetail,
} from "@/lib/server/local-store";
import { createSupabaseServerClient } from "@/lib/server/supabase";
import { reviewDecisionSchema } from "@/lib/validation";
import type { ReviewDecision } from "@/lib/types";

export async function POST(
  req: NextRequest,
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

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  const parsed = reviewDecisionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid review decision." },
      { status: 400 }
    );
  }

  const { id } = await context.params;
  const decision = parsed.data.decision as ReviewDecision;
  const note = parsed.data.note?.trim() || null;
  const nowIso = new Date().toISOString();

  if (getDataMode() === "supabase") {
    const supabase = await createSupabaseServerClient();
    const { error: updateErr } = await supabase
      .from("reports")
      .update({ review_decision: decision, updated_at: nowIso })
      .eq("id", id);

    if (updateErr) {
      return NextResponse.json({ error: "Failed to save decision." }, { status: 500 });
    }

    await supabase.from("report_reviews").insert({
      report_id: id,
      reviewer_id: user.id,
      decision,
      note,
      reviewed_at: nowIso,
    });

    return NextResponse.json({ ok: true, decision, reviewedAt: nowIso });
  }

  const store = readLocalStore();
  const report = store.reports.find((r) => r.id === id);
  if (!report) {
    return NextResponse.json({ error: "Report not found." }, { status: 404 });
  }

  report.reviewDecision = decision;
  report.updatedAt = nowIso;

  store.reviews.push({
    id: `rv-${crypto.randomUUID().slice(0, 8)}`,
    reportId: report.id,
    reviewerId: user.id,
    decision,
    note,
    reviewedAt: nowIso,
  });

  writeLocalStore(store);

  return NextResponse.json({
    report: hydrateAdminDetail(store, report),
  });
}
