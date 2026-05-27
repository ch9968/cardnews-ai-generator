import { createBrowserClient } from "@supabase/ssr";
import { getBrowserSupabaseEnv } from "@/lib/supabase/env";

export function createClient() {
  const { url, anonKey } = getBrowserSupabaseEnv();
  return createBrowserClient(url, anonKey);
}
