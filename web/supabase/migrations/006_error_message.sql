-- 006_error_message.sql
-- card_news 테이블에 error_message 컬럼 추가
-- 생성 실패 시 에러 원인을 저장하기 위한 컬럼

ALTER TABLE card_news
  ADD COLUMN IF NOT EXISTS error_message TEXT;
