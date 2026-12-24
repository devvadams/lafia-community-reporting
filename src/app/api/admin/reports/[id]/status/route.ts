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
import { updateStatusSchema } from "@/lib/validation";
import type { ReportStatus } from "@/lib/types";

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

  const parsed = updateStatusSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid status." },
      { status: 400 }
    );
  }

  const { id } = await context.params;
  const newStatus = parsed.data.status as ReportStatus;
  const note = parsed.data.note?.trim() || null;
  const nowIso = new Date().toISOString();

  if (getDataMode() === "supabase") {
    const supabase = await createSupabaseServerClient();
    const { data: current } = await supabase
      .from("reports")
      .select("status")
      .eq("id", id)
      .single();

    if (!current) {
      return NextResponse.json({ error: "Report not found." }, { status: 404 });
    }

    const { error: updateErr } = await supabase
      .from("reports")
      .update({ status: newStatus, updated_at: nowIso })
      .eq("id", id);

    if (updateErr) {
      return NextResponse.json({ error: "Failed to update status." }, { status: 500 });
    }

    await supabase.from("report_status_history").insert({
      report_id: id,
      previous_status: current.status,
      new_status: newStatus,
      changed_by: user.id,
      note,
      changed_at: nowIso,
    });

    return NextResponse.json({ ok: true, status: newStatus, changedAt: nowIso });
  }

  const store = readLocalStore();
  const report = store.reports.find((r) => r.id === id);
  if (!report) {
    return NextResponse.json({ error: "Report not found." }, { status: 404 });
  }

  const previousStatus = report.status;
  report.status = newStatus;
  report.updatedAt = nowIso;

  store.statusHistory.push({
    id: `sh-${crypto.randomUUID().slice(0, 8)}`,
    reportId: report.id,
    previousStatus,
    newStatus,
    changedBy: user.id,
    note,
    changedAt: nowIso,
  });

  writeLocalStore(store);

  return NextResponse.json({
    report: hydrateAdminDetail(store, report),
  });
}
