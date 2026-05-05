-- 005_google_provider_and_storage.sql
-- Google provider 추가 + 이미지 저장용 Supabase Storage 버킷 생성

-- ============================================================
-- 1. api_keys: provider CHECK 제약조건에 'google' 추가
-- ============================================================
ALTER TABLE api_keys DROP CONSTRAINT IF EXISTS api_keys_provider_check;
ALTER TABLE api_keys ADD CONSTRAINT api_keys_provider_check
  CHECK (provider IN ('openai', 'anthropic', 'google'));

-- ============================================================
-- 2. api_usage: provider CHECK 제약조건에 'google' 추가
-- ============================================================
ALTER TABLE api_usage DROP CONSTRAINT IF EXISTS api_usage_provider_check;
ALTER TABLE api_usage ADD CONSTRAINT api_usage_provider_check
  CHECK (provider IN ('openai', 'anthropic', 'google'));

-- ============================================================
-- 3. Storage: card-images 버킷 생성
-- ============================================================
INSERT INTO storage.buckets (id, name, public)
VALUES ('card-images', 'card-images', true)
ON CONFLICT (id) DO NOTHING;

-- 인증된 사용자만 업로드 가능
CREATE POLICY "card_images_insert" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'card-images'
    AND auth.role() = 'authenticated'
  );

-- 누구나 읽기 가능 (public 버킷)
CREATE POLICY "card_images_select" ON storage.objects
  FOR SELECT USING (
    bucket_id = 'card-images'
  );

-- 본인 업로드 파일만 삭제 가능
CREATE POLICY "card_images_delete" ON storage.objects
  FOR DELETE USING (
    bucket_id = 'card-images'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );
