-- 004_generation_progress.sql
-- generation_progress 컬럼 추가 및 status 제약 조건 업데이트

-- 1. generation_progress 컬럼 추가 (0~100, 생성 진행률)
ALTER TABLE card_news
  ADD COLUMN IF NOT EXISTS generation_progress INT NOT NULL DEFAULT 0;

-- 2. 기존 status CHECK 제약 조건 제거 후 재생성 (generating, failed 추가)
ALTER TABLE card_news
  DROP CONSTRAINT IF EXISTS card_news_status_check;

ALTER TABLE card_news
  ADD CONSTRAINT card_news_status_check
    CHECK (status IN ('generating', 'pending', 'approved', 'revision_requested', 'published', 'failed'));
