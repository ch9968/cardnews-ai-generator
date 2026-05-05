-- 003_slide_image_fields.sql
-- 카드 슬라이드에 이미지 및 슬라이드 유형 필드 추가

ALTER TABLE card_slides
  ADD COLUMN IF NOT EXISTS image_url TEXT,
  ADD COLUMN IF NOT EXISTS image_prompt TEXT,
  ADD COLUMN IF NOT EXISTS slide_type TEXT NOT NULL DEFAULT 'content'
    CHECK (slide_type IN ('cover', 'content')),
  ADD COLUMN IF NOT EXISTS category_tag TEXT;

-- api_usage 테이블에 date 컬럼 추가 (settings 페이지 쿼리 호환)
ALTER TABLE api_usage
  ADD COLUMN IF NOT EXISTS date DATE NOT NULL DEFAULT CURRENT_DATE;

CREATE INDEX IF NOT EXISTS idx_api_usage_date ON api_usage(user_id, date);
