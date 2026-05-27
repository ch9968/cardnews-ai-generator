-- 009_harden_functions.sql
-- 보안 하드닝: 함수 search_path 고정 + 트리거 함수 RPC 실행 권한 회수

-- 1. search_path 고정 (mutable search_path WARN 해소)
ALTER FUNCTION public.update_updated_at() SET search_path = '';
ALTER FUNCTION public.handle_new_user() SET search_path = '';

-- 2. handle_new_user는 auth.users 트리거 전용. REST RPC로 노출될 필요 없음.
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM anon, authenticated, public;
