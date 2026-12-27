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
          "Password reset emails are available only when Supabase Auth is configured.",
      },
      { status: 400 }
    );
  }

  const { email } = parsed.data;
  const requestOrigin = new URL(req.url).origin;
  const envSiteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/$/, "");
  const prodVercelHost = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim()
    .replace(/^https?:\/\//, "")
    .replace(/\/$/, "");
  const siteUrl =
    envSiteUrl || (prodVercelHost ? `https://${prodVercelHost}` : requestOrigin);

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${siteUrl}/auth/callback?next=/auth/reset-password`,
  });

  if (error) {
    console.error("Password reset request error:", error.message);
  }

  // Always return a generic success response to prevent account enumeration.
  return NextResponse.json({
    ok: true,
    message:
      "If an account exists for that email address, a password reset link has been sent.",
  });
}
