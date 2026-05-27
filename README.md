# cardnews-ai-generator

> AI-driven Korean card-news generator with per-customer brand templates and a 4-step Gemini pipeline.

브랜드 콘텐츠 운영하는 사람을 대신해서, AI가 트렌드를 잡고 카드뉴스 슬라이드를 통째로 만들어주는 도구.

## What it does

대시보드에서 주제 한 줄 (또는 자동 주제) 입력하면:

1. **Auto-topic discovery** (선택) — 최근 AI/뉴스 헤드라인 크롤 후 Gemini Flash로 카드뉴스에 어울리는 주제 자동 선정 (`auto_topics`)
2. **4-step content pipeline** — Gemini 3.1 Pro + Flash + Google Search grounding 으로 주제 리서치 → 편집장(아웃라인) → 리서처(팩트체크) → 작가(슬라이드 본문)
3. **Per-customer brand template 적용** — DB에 저장된 고객별 design tokens / 컴포넌트 디렉토리로 같은 콘텐츠를 다른 브랜드 룩으로 렌더
4. **Background image generation** — 슬라이드별 이미지 별도 큐로 비동기 생성, 완료될 때마다 DB 업데이트
5. **HTML/CSS 슬라이드 미리보기** — 표지(CoverSlide) + 본문(ContentSlide) 컴포넌트로 즉시 확인 → 그대로 PNG export

매주 카드뉴스 4~8장을 손으로 짜는 시간이 통째로 사라짐.

## Why I built this

브랜드 SNS 운영하는 한국 자영업자나 1인 스타트업 운영자가 매주 카드뉴스 콘텐츠 만드느라 시간을 가장 많이 쓴다. 시중 도구는 보통 두 갈래다 — Canva 같은 디자인 툴 (콘텐츠는 본인이 다 써야 함) 아니면 generic AI 글쓰기 (브랜드 톤 안 맞음). 그래서 직접 만들었다, 세 가지를 하나로 묶어서:

- 트렌드를 직접 들고 오는 자동 주제 선정 (뉴스 크롤 + Gemini)
- 표지/본문 슬라이드 단위로 정확하게 짜는 다단계 AI 파이프라인
- 고객마다 다른 브랜드 룩을 DB-driven 템플릿 시스템으로 분리 (앱 1개로 N개 브랜드)

## Tech Stack

| Layer | Technology |
|---|---|
| Web framework | Next.js 16 (App Router), React 19 |
| Language | TypeScript (strict), Python 3.11 |
| Styling | Tailwind CSS v4, shadcn/ui, dark/light theme |
| Backend API | FastAPI, Pydantic, Uvicorn |
| Database | Supabase (Postgres + RLS + Storage) |
| Auth | Supabase Auth (Google OAuth) |
| AI | Google Gemini 3.1 Pro / Flash + Google Search grounding |
| Validation | Zod (web), Pydantic (api) |
| Service auth | HMAC-style `X-API-Key` 헤더 + Supabase JWT 양방향 지원 |
| Deploy | Vercel (web), Heroku (api), Supabase Cloud (db) |
| Container | Docker (api/) |

## Architecture

```mermaid
flowchart LR
    User([User]) -->|로그인| Web[Next.js / Vercel]
    Web -->|가벼운 작업| Actions[Server Actions]
    Web -->|무거운 AI 작업| API[FastAPI / Heroku]
    Actions --> DB[(Supabase)]
    API --> DB
    API -->|Step 0,2| Search[Google Search]
    API -->|Step 0~3| Gemini[(Gemini 3.1 Pro / Flash)]
    API -->|이미지 생성| ImgGen[(Image Gen API)]
    DB --> Templates[(Per-customer<br/>templates)]
    Templates --> Web
```

**Role separation:**

| 위치 | 역할 | 금지 |
|---|---|---|
| `web/lib/actions/` | 즉시 응답 가벼운 작업 (DB stub, 상태 조회, 설정 변경) | AI API 직접 호출 |
| `web/app/api/` | Vercel timeout 내 비동기 작업 | — |
| `api/` (FastAPI) | Vercel timeout 초과하는 AI 파이프라인, 이미지 생성 | 유저 인증 (Supabase Auth가 담당) |

## 4-Step AI Pipeline

핵심 로직: [`api/services/pipeline_service.py`](api/services/pipeline_service.py).

| Step | 모델 | 역할 |
|---|---|---|
| **0. Topic Research** | Gemini 3.1 Pro + Google Search | 주제 키워드로 최신 정보 검색해 한 줄 summary 생성 |
| **1. Editor** | Gemini Flash | 슬라이드 N장의 outline (제목 + 핵심 메시지) 작성 |
| **2. Researcher** | Gemini 3.1 Pro + Google Search | outline 기반 팩트체크 + 통계/사례 수집 |
| **3. Writer** | Gemini 3.1 Pro | 최종 슬라이드 본문 (표지 + content slides) 작성 |

각 Step은 progress callback으로 web 쪽에 실시간 진행률 통보 (20% → 40% → 60% → 75% → 100%).

토큰 / 비용은 step별로 누적해서 카드 메타데이터에 저장 (`api/utils/pricing.py`). 실패 시 Step 0는 graceful fallback (학습 데이터 기반 진행), Step 1~3은 retry + error 반환.

## Per-Customer Template System

같은 코드베이스, 같은 AI 파이프라인 — 그러나 **고객마다 완전히 다른 브랜드 룩**.

DB 구조:

```sql
templates (
  id uuid pk,
  slug text unique,            -- 'default', 'brand-a', ...
  name text,
  brand_color text,
  target_audience text,        -- writer prompt 입력
  target_mindset text,
  design_config jsonb          -- font, color, layout overrides
)
```

조회 fallback 3단계:
1. `news_sources.template_id` (소스 단위)
2. `settings.template_id` (유저 단위)
3. `default` (시스템 기본)

렌더링은 디렉토리 기반 컴포넌트 매핑:

```
web/components/templates/
├── default/
│   ├── CoverSlide.tsx
│   └── ContentSlide.tsx
├── brand-a/
│   ├── CoverSlide.tsx
│   └── ContentSlide.tsx
└── ...
```

`getTemplate(slug)` registry가 slug → 컴포넌트 매핑. 새 고객 온보딩 시 (1) DB에 row 추가 + (2) 컴포넌트 디렉토리 추가 → 끝.

## Security

- **Service-to-service auth** — Vercel → Heroku 호출 시 `X-API-Key` 헤더 필수, FastAPI `dependencies.py`에서 검증
- **Dual auth on mutation endpoints** — Supabase JWT (Bearer) 또는 API key, 둘 중 하나
- **Supabase RLS** — 모든 테이블 row-level security, `auth.uid()` 검증
- **Service role key** — 서버 전용, 클라이언트 노출 절대 금지
- **CORS** — 프로덕션은 `ALLOWED_ORIGINS` 화이트리스트, 와일드카드 X
- **`.env` 격리** — `.env*.local`, `api/.env` 모두 gitignore + Vercel/Heroku dashboard 관리

## Setup

### Prerequisites

- Node.js 20+, npm
- Python 3.11
- Supabase 프로젝트 (Google OAuth provider 활성화)
- Google AI Studio API key (Gemini)
- Heroku 계정 (FastAPI 호스트용)

### Local

```bash
# Web
cd web
cp .env.local.example .env.local   # 채우기
npm install
npm run dev                         # http://localhost:3000

# API (별도 터미널)
cd api
cp .env.example .env                # 채우기
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

또는 root에서 한 번에:

```bash
npm install                # concurrently
npm run dev                # api + web 동시 실행
```

### Required env vars

`web/.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<paste-your-anon-key>
SUPABASE_SERVICE_ROLE_KEY=<paste-your-service-role-key>
API_BASE_URL=http://localhost:8000        # 또는 Heroku URL
API_SECRET_KEY=                           # api/.env 와 동일하게
```

`api/.env`:

```env
API_SECRET_KEY=
SUPABASE_URL=https://<project-ref>.supabase.co
SUPABASE_SERVICE_ROLE_KEY=<paste-your-service-role-key>
GOOGLE_API_KEY=                           # Gemini
ANTHROPIC_API_KEY=                        # 옵션, 보조 서비스용
ALLOWED_ORIGINS=http://localhost:3000
```

### Deploy

- **Web** → Vercel (root: `web/`, env vars 위와 동일)
- **API** → Heroku (`git subtree push --prefix api heroku main` 또는 Dockerfile 빌드)
- **DB** → Supabase Cloud (스키마는 `web/supabase/migrations/`)

자세한 절차: [`docs/DEPLOY.md`](docs/DEPLOY.md), [`docs/API.md`](docs/API.md).

## Project Structure

```
cardnews-ai-generator/
├── web/                          # Next.js (Vercel)
│   ├── app/
│   │   ├── (auth)/               # 공개 라우트 그룹 (login)
│   │   ├── (app)/                # 인증 필요 라우트 그룹
│   │   ├── api/                  # API Routes
│   │   └── auth/callback/        # OAuth 콜백
│   ├── components/
│   │   ├── ui/                   # shadcn/ui (생성됨)
│   │   └── templates/            # 고객별 슬라이드 컴포넌트
│   ├── lib/
│   │   ├── supabase/             # browser/server/admin 클라이언트
│   │   ├── actions/              # Server Actions
│   │   └── validations/          # Zod schemas
│   ├── supabase/migrations/      # DB 스키마
│   └── types/supabase.ts         # 자동 생성 타입
├── api/                          # FastAPI (Heroku)
│   ├── main.py                   # 앱 + CORS
│   ├── routers/
│   │   ├── auto_topics.py        # 뉴스 → 주제 선정
│   │   ├── generate_card.py      # 4-step 파이프라인 트리거
│   │   └── generate_images.py    # 백그라운드 이미지 생성
│   ├── services/
│   │   ├── pipeline_service.py   # 4-step orchestrator
│   │   ├── gemini_service.py     # Gemini 클라이언트 + 비용 계산
│   │   ├── anthropic_service.py  # Anthropic 클라이언트 (보조)
│   │   ├── news_service.py       # 뉴스 크롤
│   │   ├── image_service.py      # 슬라이드 이미지 생성
│   │   └── prompts.py            # 4-step 프롬프트 빌더
│   ├── utils/                    # retry, pricing, logging, supabase helpers
│   ├── Dockerfile
│   ├── Procfile                  # Heroku worker
│   └── runtime.txt               # python-3.11
└── docs/                         # 아키텍처 / 배포 / DB / Auth 문서
```

## Docs

- [`docs/INIT.md`](docs/INIT.md) — Project init 절차
- [`docs/DATABASE.md`](docs/DATABASE.md) — Supabase 스키마 + RLS
- [`docs/AUTH.md`](docs/AUTH.md) — Google OAuth + 미들웨어
- [`docs/ACTIONS.md`](docs/ACTIONS.md) — Server Actions 패턴
- [`docs/API.md`](docs/API.md) — FastAPI 백엔드 스펙
- [`docs/AI_COST.md`](docs/AI_COST.md) — 토큰/비용 계산 & 모델 라우팅
- [`docs/TESTING.md`](docs/TESTING.md) — 테스트 전략
- [`docs/DEPLOY.md`](docs/DEPLOY.md) — Vercel + Heroku 배포

## License

MIT
