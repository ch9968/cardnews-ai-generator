import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/dashboard";

  if (code) {
    try {
      const supabase = await createClient();
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (error) {
        console.error("[auth/callback] 코드 교환 실패:", error.message);
        return NextResponse.redirect(`${origin}/login?error=auth_failed`);
      }
    } catch (error) {
      console.error("[auth/callback] Supabase 설정 오류:", error);
      return NextResponse.redirect(`${origin}/login?error=supabase_config`);
    }
  } else {
    // code가 없으면 OAuth 오류로 처리
    return NextResponse.redirect(`${origin}/login?error=missing_code`);
  }

  return NextResponse.redirect(`${origin}${next}`);
}
