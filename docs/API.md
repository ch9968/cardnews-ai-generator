# Backend API (FastAPI)

Vercel 무료 플랜 timeout(10s) 초과하는 무거운 AI 작업을 처리하는 백엔드.

## Stack

- Python 3.11+, FastAPI
- AI: `anthropic`, `google-generativeai`
- Supabase: `supabase-py`
- 배포: Heroku (GitHub Student Pack: $13/월 × 24개월 = $312 크레딧, Eco Dyno)

## Directory Structure

```
api/
├── main.py              # FastAPI app + CORS 설정
├── routers/             # 엔드포인트별 라우터
├── services/            # AI 호출, 재시도, 비용 계산 등 비즈니스 로직
├── prompts/             # AI 프롬프트 (0_xxx.py, 1_xxx.py — 실행 순서 접두사)
├── requirements.txt     # fastapi, uvicorn, anthropic, google-generativeai, supabase
└── .env
```

## Service-to-Service Auth

Next.js → FastAPI 호출 시 **반드시 `API_SECRET_KEY` 헤더 포함**. 유저 인증은 Supabase Auth가 담당하지만, FastAPI 엔드포인트 자체를 외부 접근으로부터 보호해야 함.

**FastAPI 측 검증 (모든 라우터에 적용):**

```python
# api/dependencies.py
import os
from fastapi import Header, HTTPException

async def verify_api_key(x_api_key: str = Header(...)):
    if x_api_key != os.environ["API_SECRET_KEY"]:
        raise HTTPException(status_code=401, detail="Invalid API key")
```

```python
# api/routers/generate.py
from dependencies import verify_api_key

router = APIRouter(dependencies=[Depends(verify_api_key)])
```

## Next.js → FastAPI Call Pattern

```typescript
// web/에서 백엔드 호출 (Server Action 또는 API Route에서만)
const res = await fetch(`${process.env.API_BASE_URL}/generate`, {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    "X-API-Key": process.env.API_SECRET_KEY!,
  },
  body: JSON.stringify({ taskId, userId }),
});
```

## Environment Variables

```env
# api/.env
API_SECRET_KEY=<generate-random-string>
SUPABASE_URL=https://xxx.supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJ...
ANTHROPIC_API_KEY=sk-ant-...
GOOGLE_API_KEY=AI...
```

`web/.env.local`에 추가:
```env
API_BASE_URL=https://[앱이름].herokuapp.com
API_SECRET_KEY=<same-random-string-as-api>
```

## Heroku Deployment

1. `heroku create [앱이름]`
2. `heroku stack:set heroku-24` (Python 3.11+ 스택)
3. `git subtree push --prefix api heroku main` (api/ 디렉토리만 배포)
4. `heroku config:set KEY=VALUE` (환경변수 설정)
5. Heroku 대시보드에서 Student Pack 크레딧 연동

## Cron Scheduling

Heroku Scheduler 무료 애드온:
```bash
heroku addons:create scheduler:standard
```
대시보드에서 주기 설정 (10분 / 1시간 / 1일).

## Rules

- 모든 엔드포인트에 `try-except` 최상위 에러 핸들링.
- 외부 API 호출 시 반드시 rate limiting 적용. rate limit 발견 시 doc에 기록.
- 로깅: Python `logging` 모듈 사용 (`print` 금지).
- **멱등성 보장** — 같은 요청 2번 실행해도 중복 데이터 생성 금지.
