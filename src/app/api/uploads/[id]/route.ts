import fs from "node:fs";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser, isAdminRole } from "@/lib/server/auth";
import { getDataMode } from "@/lib/server/config";
import { readLocalStore, getUploadsDir } from "@/lib/server/local-store";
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
    const { data: img } = await supabase
      .from("report_images")
      .select("id, report_id, storage_path, content_type, reports(user_id)")
      .eq("id", id)
      .single();

    if (!img) {
      return NextResponse.json({ error: "Image not found." }, { status: 404 });
    }

    const rep = Array.isArray(img.reports) ? img.reports[0] : img.reports;
    if (rep?.user_id !== user.id && !isAdminRole(user)) {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }

    const { data: signed, error } = await supabase.storage
      .from("report-images")
      .createSignedUrl(img.storage_path, 300);

    if (error || !signed?.signedUrl) {
      return NextResponse.json({ error: "Image unavailable." }, { status: 500 });
    }

    return NextResponse.redirect(signed.signedUrl);
  }

  const store = readLocalStore();
  const image = store.images.find((i) => i.id === id);
  if (!image) {
    return NextResponse.json({ error: "Image not found." }, { status: 404 });
  }

  const report = store.reports.find((r) => r.id === image.reportId);
  if (!report || (report.userId !== user.id && !isAdminRole(user))) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  // Prevent path traversal
  const uploadsDir = path.resolve(getUploadsDir());
  const filePath = path.resolve(uploadsDir, path.basename(image.storagePath));
  if (!filePath.startsWith(uploadsDir) || !fs.existsSync(filePath)) {
    return NextResponse.json({ error: "File missing." }, { status: 404 });
  }

  const buffer = fs.readFileSync(filePath);
  return new NextResponse(buffer, {
    status: 200,
    headers: {
      "Content-Type": image.contentType,
      "Cache-Control": "private, max-age=300",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
