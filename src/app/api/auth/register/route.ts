import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { registerSchema } from "@/lib/validation";
import { getDataMode } from "@/lib/server/config";
import { hashPassword } from "@/lib/server/crypto";
import {
  readLocalStore,
  writeLocalStore,
  toPublicUser,
} from "@/lib/server/local-store";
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

  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Check your input." },
      { status: 400 }
    );
  }

  const { displayName, email, password } = parsed.data;

  if (getDataMode() === "supabase") {
    const supabase = await createSupabaseServerClient();
    const requestOrigin = new URL(req.url).origin;
    const siteUrl =
      process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") || requestOrigin;

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { display_name: displayName },
        emailRedirectTo: `${siteUrl}/auth/callback?next=/report`,
      },
    });

    if (error) {
      const msg = error.message.toLowerCase();
      if (
        error.code === "user_already_exists" ||
        msg.includes("already registered") ||
        msg.includes("already exists")
      ) {
        return NextResponse.json(
          {
            error:
              "An account with this email address already exists. Please sign in instead.",
            alreadyExists: true,
          },
          { status: 409 }
        );
      }
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    // When email confirmation is enabled, Supabase prevents account enumeration
    // by returning an obfuscated user with an empty `identities` array instead
    // of an error for already-confirmed emails.
    if (
      data.user &&
      Array.isArray(data.user.identities) &&
      data.user.identities.length === 0
    ) {
      return NextResponse.json(
        {
          error:
            "An account with this email address already exists. Please sign in instead.",
          alreadyExists: true,
        },
        { status: 409 }
      );
    }

    return NextResponse.json(
      {
        user: data.user
          ? {
              id: data.user.id,
              email: data.user.email ?? email,
              displayName,
              role: "resident",
              createdAt: data.user.created_at,
            }
          : null,
        requiresEmailConfirmation: !data.session,
      },
      { status: 201 }
    );
  }

  const store = readLocalStore();
  if (store.users.some((u) => u.email.toLowerCase() === email)) {
    return NextResponse.json(
      {
        error:
          "An account with this email address already exists. Please sign in instead.",
        alreadyExists: true,
      },
      { status: 409 }
    );
  }

  // Always assign 'resident' role server-side (PRD Section 12.1).
  const newUser = {
    id: `usr-${crypto.randomUUID().slice(0, 8)}`,
    email,
    displayName,
    role: "resident" as const,
    passwordHash: hashPassword(password),
    createdAt: new Date().toISOString(),
  };

  store.users.push(newUser);
  writeLocalStore(store);

  const isHttps =
    req.headers.get("x-forwarded-proto") === "https" ||
    req.url.startsWith("https://");
  await setLocalSessionCookie(newUser.id, isHttps);

  return NextResponse.json({ user: toPublicUser(newUser) }, { status: 201 });
}
