-- 008_allow_last_slide_type.sql
-- thegrant 템플릿의 마지막 슬라이드 타입(last) 저장을 허용

ALTER TABLE card_slides
  DROP CONSTRAINT IF EXISTS card_slides_slide_type_check;

ALTER TABLE card_slides
  ADD CONSTRAINT card_slides_slide_type_check
  CHECK (slide_type IN ('cover', 'content', 'last'));
