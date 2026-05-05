# Project Init

"init해줘" 명령 시 아래 전체를 자동 실행. 시크릿 수집 시에만 멈춤.

## Step 1: Scaffold

```bash
npx create-next-app@latest web --typescript --tailwind --eslint --app --no-src-dir --import-alias "@/*"
cd web && npx shadcn@latest init
cd web && npx shadcn@latest add sonner
cd web && npm install @supabase/supabase-js @supabase/ssr zod
```

## Step 2: Create Directory Structure

```
web/middleware.ts
web/lib/supabase/client.ts       # Browser Supabase client (createBrowserClient)
web/lib/supabase/server.ts       # Server Supabase client (createServerClient with cookies)
web/lib/supabase/middleware.ts    # Middleware helper (updateSession)
web/lib/supabase/helpers.ts      # DB helper functions
web/lib/actions/                  # Server Actions
web/lib/validations/              # Zod schemas
web/types/supabase.ts            # Placeholder: "// Run: npx supabase gen types ..."
web/supabase/migrations/
web/app/(auth)/login/page.tsx    # Login page with Google OAuth button
web/app/(auth)/layout.tsx        # Auth layout (centered, no sidebar)
web/app/(app)/layout.tsx         # App layout (with sidebar/nav)
web/app/(app)/dashboard/page.tsx # Default landing after login
web/app/auth/callback/route.ts   # OAuth callback handler (see docs/AUTH.md)
api/main.py                      # FastAPI entrypoint
api/dependencies.py              # 공통 의존성 (API key 검증 등)
api/routers/                     # Endpoint routers
api/services/                    # AI 호출 등 비즈니스 로직
api/prompts/                     # AI 프롬프트 (0_xxx.py, 1_xxx.py — 실행 순서 접두사)
api/requirements.txt             # fastapi, uvicorn, anthropic, google-generativeai, supabase
api/Procfile                     # "web: uvicorn main:app --host 0.0.0.0 --port $PORT"
api/runtime.txt                  # "python-3.11.11"
api/.env.example                 # Template with placeholder keys
docs/
PLAN.md                          # "# Project Plan\n\n## Current Stage\nInit complete."
```

## Step 3: Config Files

- **`.gitignore`**: `node_modules/`, `.next/`, `.env*`, `.mcp.json`, `__pycache__/`, `.vercel/`
- **`web/.env.local.example`**:
```env
NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...
API_BASE_URL=https://[앱이름].herokuapp.com
API_SECRET_KEY=<generate-random-string>
```
- **`api/.env.example`**:
```env
API_SECRET_KEY=<same-random-string-as-web>
SUPABASE_URL=https://xxx.supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJ...
ANTHROPIC_API_KEY=sk-ant-...
GOOGLE_API_KEY=AI...
```
- **`.mcp.json.example`**:
```json
{
  "mcpServers": {
    "supabase": {
      "command": "npx",
      "args": ["-y", "supabase-mcp-server"],
      "env": { "SUPABASE_ACCESS_TOKEN": "<generate-at-supabase-dashboard>" }
    }
  }
}
```
Token 생성: https://supabase.com/dashboard/account/tokens

## Step 4: Git + GitHub

```bash
git init
git add -A
git commit -m "chore: project init"
# Create PRIVATE GitHub repo using current directory name, push to main
```

## Step 5: Collect Secrets (여기서만 멈춤)

한 번에 물어보기:

1. **Supabase project URL** + **anon key** + **service role key** → `web/.env.local`, `api/.env`
2. **Supabase access token** → `.mcp.json`
3. **GitHub repo** 생성 확인

## After Init — Manual Steps (안내)

- [ ] **Vercel**: GitHub repo import → Root Directory = `web/` → env vars 설정
- [ ] **Heroku**: 앱 생성 → api/ 배포 (see `docs/API.md`)
- [ ] **Supabase**: 프로젝트 생성 (if not exists) → 키 복사
- [ ] **Supabase**: Google OAuth 활성화 (Authentication → Providers → Google)
