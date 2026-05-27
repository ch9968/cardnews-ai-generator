-- 010_templates_and_schema_sync.sql
-- 커밋된 코드/타입과 어긋난 스키마 동기화:
--   - templates 테이블 복구 (공용 카탈로그)
--   - settings/news_sources에 template_id FK 추가
--   - card_news.source_urls 추가
--   - settings의 미사용 brand_*/target_* 컬럼 제거 (코드가 안 읽음)

-- ============================================================
-- 1. templates: 공용 디자인 템플릿 카탈로그 (user_id 없음)
-- ============================================================
CREATE TABLE templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  brand_name TEXT,
  brand_description TEXT,
  brand_keywords TEXT[],
  content_domain TEXT,
  target_audience TEXT NOT NULL DEFAULT '',
  target_mindset TEXT NOT NULL DEFAULT '',
  design_config JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE templates ENABLE ROW LEVEL SECURITY;

-- 공용 카탈로그: user_id가 없으므로 auth.uid() 스코프 불가.
-- 로그인 사용자에게 읽기만 허용. 쓰기는 service_role(RLS 우회)로만.
CREATE POLICY "templates_select_authenticated" ON templates
  FOR SELECT TO authenticated USING (true);

CREATE TRIGGER templates_updated_at
  BEFORE UPDATE ON templates
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ============================================================
-- 2. settings: template_id FK 추가 + 미사용 컬럼 제거
-- ============================================================
ALTER TABLE settings
  ADD COLUMN template_id UUID REFERENCES templates(id) ON DELETE SET NULL;

ALTER TABLE settings
  DROP COLUMN brand_name,
  DROP COLUMN brand_description,
  DROP COLUMN brand_keywords,
  DROP COLUMN target_audience,
  DROP COLUMN target_mindset;

-- ============================================================
-- 3. news_sources: template_id FK 추가
-- ============================================================
ALTER TABLE news_sources
  ADD COLUMN template_id UUID REFERENCES templates(id) ON DELETE SET NULL;

-- ============================================================
-- 4. card_news: source_urls(jsonb) 추가
-- ============================================================
ALTER TABLE card_news
  ADD COLUMN source_urls JSONB;
