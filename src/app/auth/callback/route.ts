import { type EmailOtpType } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";
import { getDataMode } from "@/lib/server/config";
import { createSupabaseServerClient } from "@/lib/server/supabase";

function sanitizeNextPath(raw: string | null): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) {
    return "/report";
  }
  return raw;
}

/**
 * Handles Supabase Auth email confirmation & recovery redirects for both:
 * - PKCE flow (`?code=...` via `exchangeCodeForSession`)
 * - Email OTP / token hash templates (`?token_hash=...&type=...` via `verifyOtp`)
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const rawNext =
    searchParams.get("next") ??
    (type === "recovery" ? "/auth/reset-password" : null);
  const safeNext = sanitizeNextPath(rawNext);

  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") || origin;

  const redirectNoStore = (target: string) => {
    const res = NextResponse.redirect(target);
    res.headers.set("Cache-Control", "private, no-store");
    return res;
  };

  if (getDataMode() === "supabase") {
    const supabase = await createSupabaseServerClient();

    if (code) {
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error) {
        return redirectNoStore(`${siteUrl}${safeNext}`);
      }
      return redirectNoStore(
        `${siteUrl}/auth?error=${encodeURIComponent(
          "Confirmation link is invalid or expired. Please sign in or request a new link."
        )}`
      );
    }

    if (tokenHash && type) {
      const { error } = await supabase.auth.verifyOtp({
        token_hash: tokenHash,
        type,
      });
      if (!error) {
        return redirectNoStore(`${siteUrl}${safeNext}`);
      }
      return redirectNoStore(
        `${siteUrl}/auth?error=${encodeURIComponent(
          "Verification link is invalid or expired. Please sign in or register again."
        )}`
      );
    }
  }

  return redirectNoStore(`${siteUrl}/auth`);
}
