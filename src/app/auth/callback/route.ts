import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { type EmailOtpType } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";
import {
  getDataMode,
  getSupabasePublishableKey,
  getSupabaseUrl,
} from "@/lib/server/config";

function sanitizeNextPath(raw: string | null): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) {
    return "/report";
  }
  return raw;
}

/**
 * Handles Supabase Auth email confirmation & password-reset redirects for both:
 * - PKCE flow (`?code=...` via `exchangeCodeForSession`)
 * - Email token-hash templates (`?token_hash=...&type=...` via `verifyOtp`)
 *
 * Explicitly attaches session cookies returned by @supabase/ssr onto the
 * NextResponse.redirect response and stays on the same request origin so
 * browsers always keep the session cookie when landing on `/auth/reset-password`.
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

  const buildRedirect = (
    target: string,
    cookiesToSet: Array<{ name: string; value: string; options: CookieOptions }> = []
  ) => {
    const res = NextResponse.redirect(target);
    cookiesToSet.forEach(({ name, value, options }) => {
      res.cookies.set(name, value, options);
    });
    res.headers.set("Cache-Control", "private, no-store");
    return res;
  };

  if (getDataMode() === "supabase") {
    const url = getSupabaseUrl();
    const publishableKey = getSupabasePublishableKey();
    if (!url || !publishableKey) {
      return buildRedirect(`${origin}/auth`);
    }

    const pendingCookies: Array<{
      name: string;
      value: string;
      options: CookieOptions;
    }> = [];

    const supabase = createServerClient(url, publishableKey, {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach((c) => pendingCookies.push(c));
        },
      },
    });

    if (code) {
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error) {
        return buildRedirect(`${origin}${safeNext}`, pendingCookies);
      }
      return buildRedirect(
        `${origin}/auth?error=${encodeURIComponent(
          "Reset or confirmation link is invalid or expired. Please request a new one."
        )}`,
        pendingCookies
      );
    }

    if (tokenHash && type) {
      const { error } = await supabase.auth.verifyOtp({
        token_hash: tokenHash,
        type,
      });
      if (!error) {
        return buildRedirect(`${origin}${safeNext}`, pendingCookies);
      }
      return buildRedirect(
        `${origin}/auth?error=${encodeURIComponent(
          "Reset or verification link is invalid or expired. Please request a new one."
        )}`,
        pendingCookies
      );
    }
  }

  return buildRedirect(`${origin}/auth`);
}
