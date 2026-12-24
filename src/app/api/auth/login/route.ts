import { NextRequest, NextResponse } from "next/server";
import { loginSchema } from "@/lib/validation";
import { getDataMode } from "@/lib/server/config";
import { verifyPassword } from "@/lib/server/crypto";
import { readLocalStore, toPublicUser } from "@/lib/server/local-store";
import { setLocalSessionCookie } from "@/lib/server/auth";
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

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Check your credentials." },
      { status: 400 }
    );
  }

  const { email, password } = parsed.data;

  if (getDataMode() === "supabase") {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error || !data.user) {
      const msg = (error?.message ?? "").toLowerCase();
      if (msg.includes("email not confirmed")) {
        return NextResponse.json(
          {
            error:
              "Please confirm your email address using the link sent to your inbox before signing in. Tap below to resend a fresh link.",
            needsConfirmation: true,
          },
          { status: 403 }
        );
      }
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("id, email, display_name, role, created_at")
      .eq("id", data.user.id)
      .single();

    if (!profile) {
      return NextResponse.json(
        {
          error:
            "Your account profile is still initializing. Please try signing in again.",
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      user: {
        id: profile.id,
        email: profile.email,
        displayName: profile.display_name,
        role: profile.role,
        createdAt: profile.created_at,
      },
    });
  }

  const store = readLocalStore();
  const user = store.users.find((u) => u.email.toLowerCase() === email);
  if (!user || !verifyPassword(password, user.passwordHash)) {
    return NextResponse.json(
      { error: "Invalid email or password." },
      { status: 401 }
    );
  }

  const isHttps =
    req.headers.get("x-forwarded-proto") === "https" ||
    req.url.startsWith("https://");
  await setLocalSessionCookie(user.id, isHttps);

  return NextResponse.json({ user: toPublicUser(user) });
}
