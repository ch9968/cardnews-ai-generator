-- 011_remove_is_auto_gen.sql
-- 수동 생성 모드 제거에 따라 card_news.is_auto_gen 컬럼 삭제.
-- 모든 카드가 자동 주제 선정으로 생성되므로 이 플래그는 항상 true가 되어 의미가 없음.
-- (코드/타입에서 is_auto_gen 참조 제거 완료 후 적용)

ALTER TABLE card_news DROP COLUMN IF EXISTS is_auto_gen;
