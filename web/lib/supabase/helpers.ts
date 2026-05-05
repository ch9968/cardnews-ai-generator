// ─── Supabase DB Helpers ────────────────────────────────────
// Reusable database operations for server actions and API routes.
// AI logic must NOT live here — only DB queries.

import { SupabaseClient } from "@supabase/supabase-js";

// ─── fetchApiKey ────────────────────────────────────────────
// Query api_keys table by user_id + provider, fallback to env vars.

export async function fetchApiKey(
  supabase: SupabaseClient,
  userId: string,
  provider: "anthropic" | "google"
): Promise<string | null> {
  const { data: row } = await supabase
    .from("api_keys")
    .select("encrypted_key")
    .eq("user_id", userId)
    .eq("provider", provider)
    .single();

  if (row?.encrypted_key) return row.encrypted_key;

  // Fallback to environment variables
  if (provider === "anthropic") {
    return process.env.ANTHROPIC_API_KEY ?? null;
  }
  // provider === "google"
  return process.env.GOOGLE_API_KEY ?? process.env.GEMINI_API_KEY ?? null;
}
