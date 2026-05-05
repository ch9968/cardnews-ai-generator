# Authentication (Google OAuth)

This project uses **Supabase Auth with Google OAuth** as the sole authentication method.

## Auth Flow

```
User clicks "Sign in with Google"
  → supabase.auth.signInWithOAuth({ provider: 'google' })
  → Google consent screen
  → Redirect to /auth/callback
  → Callback route exchanges code for session
  → Redirect to /dashboard
```

## Auth Callback Route (`app/auth/callback/route.ts`)

```typescript
import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  const next = searchParams.get('next') ?? '/dashboard'

  if (code) {
    const supabase = await createClient()
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error) {
      return NextResponse.redirect(`${origin}${next}`)
    }
  }

  return NextResponse.redirect(`${origin}/login?error=auth`)
}
```

## Middleware (`web/middleware.ts`)

Middleware runs **before every request**. It does two things:
1. Refreshes the user's session (keeps them logged in).
2. Protects `(app)/` routes — if not logged in, redirects to `/login`.

```typescript
import { type NextRequest, NextResponse } from 'next/server'
import { updateSession } from '@/lib/supabase/middleware'

export async function middleware(request: NextRequest) {
  return await updateSession(request)
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'],
}
```

The `updateSession` helper in `lib/supabase/middleware.ts` should:
- Create a Supabase server client with cookie handling.
- Call `supabase.auth.getUser()` to refresh the session.
- If user is NOT authenticated and path is a protected route → redirect to `/login`.
  - Note: `(app)` route group은 URL에 나타나지 않음. 실제 URL 기준으로 판단 (예: `/dashboard`, `/settings` 등).
  - 공개 경로(`/login`, `/auth/callback`)와 정적 파일을 제외한 나머지를 보호.
- If user IS authenticated and path is `/login` → redirect to `/dashboard`.

## Rules

- **Never use `getSession()` alone to check auth** — always use `getUser()` which validates with the server.
- All pages under `(app)/` require authentication (enforced by middleware).
- All pages under `(auth)/` are public (login, signup).
- After login → redirect to `/dashboard` (or the original intended URL).
- After logout → redirect to `/login`.
- `AuthSessionMissingError` → redirect to `/login`, not a toast.
