import { cookies } from "next/headers";
import { getDataMode } from "./config";
import { signToken, verifySignedToken } from "./crypto";
import {
  getLocalSessionSecret,
  readLocalStore,
  toPublicUser,
} from "./local-store";
import { createSupabaseServerClient } from "./supabase";
import type { UserProfile } from "../types";

export const SESSION_COOKIE_NAME = "lafia_session";
const SESSION_TTL_MS = 7 * 24 * 3600 * 1000; // 7 days

interface LocalSessionPayload {
  uid: string;
  exp: number;
}

export async function setLocalSessionCookie(userId: string, secure = false) {
  const payload: LocalSessionPayload = {
    uid: userId,
    exp: Date.now() + SESSION_TTL_MS,
  };
  const token = signToken(JSON.stringify(payload), getLocalSessionSecret());
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure,
    path: "/",
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
  });
}

export async function clearLocalSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function getCurrentUser(): Promise<UserProfile | null> {
  if (getDataMode() === "supabase") {
    try {
      const supabase = await createSupabaseServerClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return null;

      const { data: profile } = await supabase
        .from("profiles")
        .select("id, email, display_name, role, created_at")
        .eq("id", user.id)
        .single();

      if (!profile) return null;
      return {
        id: profile.id,
        email: profile.email,
        displayName: profile.display_name,
        role: profile.role,
        createdAt: profile.created_at,
      };
    } catch {
      return null;
    }
  }

  // Local prototype mode
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const raw = verifySignedToken(token, getLocalSessionSecret());
  if (!raw) return null;

  try {
    const payload = JSON.parse(raw) as LocalSessionPayload;
    if (!payload.uid || typeof payload.exp !== "number" || payload.exp < Date.now()) {
      return null;
    }
    const store = readLocalStore();
    const user = store.users.find((u) => u.id === payload.uid);
    return user ? toPublicUser(user) : null;
  } catch {
    return null;
  }
}

export function isAdminRole(user: UserProfile | null): boolean {
  return Boolean(
    user && (user.role === "admin" || user.role === "system_admin")
  );
}
