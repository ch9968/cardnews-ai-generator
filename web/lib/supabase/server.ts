import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { getBrowserSupabaseEnv } from "@/lib/supabase/env";

// Optional local mock mode for UI-only capture/demo.
// For real Supabase usage, keep NEXT_PUBLIC_UI_MOCK=false.
const MOCK = process.env.NEXT_PUBLIC_UI_MOCK === "true";

function createMockClient(): unknown {
  const mockUser = {
    id: "00000000-0000-0000-0000-000000000000",
    email: "demo@cardnews.local",
    created_at: new Date().toISOString(),
    user_metadata: { full_name: "Demo User" },
    app_metadata: {},
    aud: "authenticated",
    role: "authenticated",
  };

  function makeQuery(isSingle = false): unknown {
    const result = isSingle ? { data: null, error: null } : { data: [], error: null };
    const handler: ProxyHandler<object> = {
      get(_t, prop: string) {
        if (prop === "then") return (resolve: (v: unknown) => void) => resolve(result);
        if (prop === "single" || prop === "maybeSingle") return () => makeQuery(true);
        return () => makeQuery(isSingle);
      },
    };
    return new Proxy({}, handler);
  }

  return {
    auth: {
      getUser: async () => ({ data: { user: mockUser }, error: null }),
      getSession: async () => ({ data: { session: null }, error: null }),
      signOut: async () => ({ error: null }),
      signInWithOAuth: async () => ({ data: { url: "/" }, error: null }),
      exchangeCodeForSession: async () => ({ data: { session: null }, error: null }),
    },
    from: () => makeQuery(false),
    rpc: async () => ({ data: null, error: null }),
    storage: {
      from: () => ({
        upload: async () => ({ data: null, error: null }),
        getPublicUrl: () => ({ data: { publicUrl: "" } }),
        remove: async () => ({ data: null, error: null }),
        list: async () => ({ data: [], error: null }),
      }),
    },
  };
}

export async function createClient() {
  if (MOCK) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return createMockClient() as any;
  }

  const cookieStore = await cookies();
  const { url, anonKey } = getBrowserSupabaseEnv();

  return createServerClient(
    url,
    anonKey,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // Server Component에서는 쿠키 설정 불가 - 무시
          }
        },
      },
    }
  );
}
