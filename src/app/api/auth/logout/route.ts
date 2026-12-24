import { NextResponse } from "next/server";
import { getDataMode } from "@/lib/server/config";
import { clearLocalSessionCookie } from "@/lib/server/auth";
import { createSupabaseServerClient } from "@/lib/server/supabase";

export async function POST() {
  if (getDataMode() === "supabase") {
    const supabase = await createSupabaseServerClient();
    await supabase.auth.signOut({ scope: "local" });
  } else {
    await clearLocalSessionCookie();
  }
  return NextResponse.json({ ok: true });
}
