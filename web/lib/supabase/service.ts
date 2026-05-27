import { createClient } from "@supabase/supabase-js";
import { getServiceSupabaseEnv } from "@/lib/supabase/env";

/**
 * Service role 클라이언트 — RLS를 bypass하므로 서버 내부 작업 전용.
 * Storage 업로드 등 서버 사이드에서 사용자 세션 없이 DB/Storage 접근이 필요할 때 사용.
 */
export function createServiceClient() {
  const { url, serviceRoleKey } = getServiceSupabaseEnv();

  return createClient(url, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
