# Database Schema Workflow

## Schema Change Process

스키마 변경 시 반드시 이 순서를 따른다:

### Step 1: Write & Apply Migration

Supabase MCP로 마이그레이션 적용하거나, `web/supabase/migrations/`에 SQL 작성 후 MCP로 적용.

### Step 2: Regenerate Types

```bash
npx supabase gen types typescript --project-id <project-id> > web/types/supabase.ts
```

### Step 3: Verify Code

- `@/types/supabase` import하는 파일들이 정상 컴파일되는지 확인.
- 변경된 컬럼을 사용하는 Server Actions, 컴포넌트 업데이트.

### Step 4: RLS Policies

새 테이블 생성 후 **반드시** RLS 정책 설정:

```sql
ALTER TABLE public.new_table ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users read own data" ON public.new_table
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users insert own data" ON public.new_table
  FOR INSERT WITH CHECK (auth.uid() = user_id);
```

**어떤 단계도 건너뛰지 않는다. 타입이 오래됐는지 확신이 없으면 재생성.**

## RLS Rules

- 유저 데이터가 있는 모든 테이블은 **반드시** RLS 활성화.
- DDL 변경 후 Supabase security advisors로 누락된 정책 확인.
- `user_id` 없는 테이블 (e.g., 글로벌 설정)은 별도 읽기/쓰기 정책 필요.

## Type Helper Patterns

```typescript
import { Database } from '@/types/supabase'

type Tables = Database['public']['Tables']
type TaskRow = Tables['tasks']['Row']       // SELECT result
type TaskInsert = Tables['tasks']['Insert'] // INSERT input
type TaskUpdate = Tables['tasks']['Update'] // UPDATE input
```
