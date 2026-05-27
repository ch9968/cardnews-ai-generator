import { createServerClient } from "@supabase/ssr";
import { getBrowserSupabaseEnv } from "@/lib/supabase/env";
import { NextResponse, type NextRequest } from "next/server";

export async function proxy(request: NextRequest) {
  // Optional local mock mode for UI capture/demo.
  if (process.env.NEXT_PUBLIC_UI_MOCK === "true") {
    return NextResponse.next({ request });
  }

  const { pathname } = request.nextUrl;
  const isPublicPath =
    pathname.startsWith("/login") ||
    pathname.startsWith("/auth") ||
    pathname.startsWith("/api");

  let env;
  try {
    env = getBrowserSupabaseEnv();
  } catch (error) {
    console.error("[proxy] Supabase 설정 오류:", error);

    if (isPublicPath) {
      return NextResponse.next({ request });
    }

    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("error", "supabase_config");
    return NextResponse.redirect(url);
  }

  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    env.url,
    env.anonKey,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  let user = null;
  try {
    const {
      data: { user: currentUser },
    } = await supabase.auth.getUser();
    user = currentUser;
  } catch (error) {
    console.error("[proxy] Supabase 사용자 조회 실패:", error);

    if (isPublicPath) {
      return NextResponse.next({ request });
    }

    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("error", "auth_failed");
    return NextResponse.redirect(url);
  }

  // 미인증 사용자 → /login 리다이렉트 (보호된 라우트)
  if (!user && !isPublicPath) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    return NextResponse.redirect(url);
  }

  // 인증된 사용자가 /login 접근 시 → /dashboard 리다이렉트
  if (user && pathname.startsWith("/login")) {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    return NextResponse.redirect(url);
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
