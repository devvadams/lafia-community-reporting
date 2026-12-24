import { NextRequest, NextResponse } from "next/server";
import { emailOnlySchema } from "@/lib/validation";
import { getDataMode } from "@/lib/server/config";
import { createSupabaseServerClient } from "@/lib/server/supabase";

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400 }
    );
  }

  const parsed = emailOnlySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Enter a valid email address." },
      { status: 400 }
    );
  }

  if (getDataMode() !== "supabase") {
    return NextResponse.json(
      {
        error:
          "Email confirmation is available only when Supabase Auth is configured.",
      },
      { status: 400 }
    );
  }

  const { email } = parsed.data;
  const requestOrigin = new URL(req.url).origin;
  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") || requestOrigin;

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.resend({
    type: "signup",
    email,
    options: {
      emailRedirectTo: `${siteUrl}/auth/callback?next=/report`,
    },
  });

  if (error) {
    console.error("Resend confirmation error:", error.message);
  }

  // Generic success response prevents email enumeration.
  return NextResponse.json({
    ok: true,
    message:
      "If that account is pending confirmation, a fresh confirmation link has been sent.",
  });
}
