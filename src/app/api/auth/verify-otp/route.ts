import { NextRequest, NextResponse } from "next/server";
import { verifyOtpSchema } from "@/lib/validation";
import { getDataMode } from "@/lib/server/config";
import { createSupabaseServerClient } from "@/lib/server/supabase";

/**
 * Verifies a 6-digit email OTP code sent during registration (`type: "signup"`).
 * On success, @supabase/ssr sets the session cookies on the response.
 */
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

  const parsed = verifyOtpSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          parsed.error.issues[0]?.message ??
          "Enter the 6-digit code from your email.",
      },
      { status: 400 }
    );
  }

  if (getDataMode() !== "supabase") {
    return NextResponse.json(
      {
        error:
          "Email OTP verification is available only when Supabase Auth is configured.",
      },
      { status: 400 }
    );
  }

  const { email, token } = parsed.data;
  const supabase = await createSupabaseServerClient();

  const { data, error } = await supabase.auth.verifyOtp({
    email,
    token,
    type: "signup",
  });

  if (error || !data.user) {
    return NextResponse.json(
      {
        error:
          error?.message ||
          "Invalid or expired 6-digit code. Request a new code and try again.",
      },
      { status: 400 }
    );
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, email, display_name, role, created_at")
    .eq("id", data.user.id)
    .single();

  return NextResponse.json({
    user: profile
      ? {
          id: profile.id,
          email: profile.email,
          displayName: profile.display_name,
          role: profile.role,
          createdAt: profile.created_at,
        }
      : {
          id: data.user.id,
          email: data.user.email ?? email,
          displayName:
            (data.user.user_metadata?.display_name as string | undefined) ||
            email.split("@")[0],
          role: "resident" as const,
          createdAt: data.user.created_at,
        },
  });
}
