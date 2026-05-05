import { createClient } from "@supabase/supabase-js";

/**
 * Service role 클라이언트 — RLS를 bypass하므로 서버 내부 작업 전용.
 * Storage 업로드 등 서버 사이드에서 사용자 세션 없이 DB/Storage 접근이 필요할 때 사용.
 */
export function createServiceClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) {
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_URL 또는 SUPABASE_SERVICE_ROLE_KEY가 설정되지 않았습니다"
    );
  }

  return createClient(url, key, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
