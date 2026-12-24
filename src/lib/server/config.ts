/**
 * Determines which backend repository is active.
 * - When NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
 *   (or legacy NEXT_PUBLIC_SUPABASE_ANON_KEY) are configured, requests use
 *   Supabase Auth + PostgreSQL/PostGIS + Storage.
 * - Otherwise, the app runs in Local Prototype Mode backed by server-side
 *   persistent JSON storage (.data/lafia-store.json) with HMAC-signed cookies
 *   and scrypt password hashing so every workflow works out of the box.
 */
export function getSupabaseUrl(): string | null {
  return process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || null;
}

export function getSupabasePublishableKey(): string | null {
  return (
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ||
    null
  );
}

export function isSupabaseConfigured(): boolean {
  return Boolean(getSupabaseUrl() && getSupabasePublishableKey());
}

export function getDataMode(): "supabase" | "local" {
  return isSupabaseConfigured() ? "supabase" : "local";
}
