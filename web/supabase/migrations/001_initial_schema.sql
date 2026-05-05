-- 001_initial_schema.sql
-- CardNews AI - 초기 데이터베이스 스키마

-- ============================================================
-- 1. profiles: auth.users 연동 프로필
-- ============================================================
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "profiles_select_own" ON profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "profiles_update_own" ON profiles
  FOR UPDATE USING (auth.uid() = id);

-- ============================================================
-- 2. settings: 유저별 자동생성 설정
-- ============================================================
CREATE TABLE settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
  daily_count INT NOT NULL DEFAULT 2,
  publish_slots TEXT[] NOT NULL DEFAULT ARRAY['06:00', '18:00'],
  brand_name TEXT,
  brand_description TEXT,
  brand_keywords TEXT[],
  auto_gen_enabled BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "settings_select_own" ON settings
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "settings_update_own" ON settings
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "settings_insert_own" ON settings
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- ============================================================
-- 3. card_news: 카드뉴스
-- ============================================================
CREATE TABLE card_news (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  topic TEXT,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'approved', 'revision_requested', 'published')),
  publish_time TIMESTAMPTZ,
  slide_count INT NOT NULL DEFAULT 0,
  is_auto_gen BOOLEAN NOT NULL DEFAULT false,
  revision_note TEXT,
  generated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  approved_at TIMESTAMPTZ,
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE card_news ENABLE ROW LEVEL SECURITY;

CREATE POLICY "card_news_select_own" ON card_news
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "card_news_insert_own" ON card_news
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "card_news_update_own" ON card_news
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "card_news_delete_own" ON card_news
  FOR DELETE USING (auth.uid() = user_id);

CREATE INDEX idx_card_news_user_status ON card_news(user_id, status);
CREATE INDEX idx_card_news_generated_at ON card_news(user_id, generated_at DESC);

-- ============================================================
-- 4. card_slides: 개별 슬라이드
-- ============================================================
CREATE TABLE card_slides (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  card_news_id UUID NOT NULL REFERENCES card_news(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  slide_index INT NOT NULL,
  heading TEXT NOT NULL,
  body TEXT,
  gradient_from TEXT NOT NULL DEFAULT '#3182F6',
  gradient_to TEXT NOT NULL DEFAULT '#5B9BF8',
  gradient_angle INT NOT NULL DEFAULT 135,
  text_color TEXT NOT NULL DEFAULT '#FFFFFF',
  font_size_heading INT NOT NULL DEFAULT 28,
  font_size_body INT NOT NULL DEFAULT 16,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (card_news_id, slide_index)
);

ALTER TABLE card_slides ENABLE ROW LEVEL SECURITY;

CREATE POLICY "card_slides_select_own" ON card_slides
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "card_slides_insert_own" ON card_slides
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "card_slides_update_own" ON card_slides
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "card_slides_delete_own" ON card_slides
  FOR DELETE USING (auth.uid() = user_id);

CREATE INDEX idx_card_slides_card ON card_slides(card_news_id, slide_index);

-- ============================================================
-- 5. api_keys: 암호화된 API 키
-- ============================================================
CREATE TABLE api_keys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  provider TEXT NOT NULL CHECK (provider IN ('openai', 'anthropic')),
  encrypted_key TEXT NOT NULL,
  key_hint TEXT NOT NULL,
  total_cost_usd NUMERIC(10, 6) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, provider)
);

ALTER TABLE api_keys ENABLE ROW LEVEL SECURITY;

CREATE POLICY "api_keys_select_own" ON api_keys
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "api_keys_insert_own" ON api_keys
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "api_keys_update_own" ON api_keys
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "api_keys_delete_own" ON api_keys
  FOR DELETE USING (auth.uid() = user_id);

-- ============================================================
-- 6. api_usage: API 비용 추적
-- ============================================================
CREATE TABLE api_usage (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  provider TEXT NOT NULL CHECK (provider IN ('openai', 'anthropic')),
  model TEXT NOT NULL,
  input_tokens INT NOT NULL DEFAULT 0,
  output_tokens INT NOT NULL DEFAULT 0,
  cost_usd NUMERIC(10, 6) NOT NULL DEFAULT 0,
  card_news_id UUID REFERENCES card_news(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE api_usage ENABLE ROW LEVEL SECURITY;

CREATE POLICY "api_usage_select_own" ON api_usage
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "api_usage_insert_own" ON api_usage
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE INDEX idx_api_usage_user_date ON api_usage(user_id, created_at DESC);
CREATE INDEX idx_api_usage_provider ON api_usage(user_id, provider);

-- ============================================================
-- updated_at 자동 갱신 트리거
-- ============================================================
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER settings_updated_at
  BEFORE UPDATE ON settings
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER card_news_updated_at
  BEFORE UPDATE ON card_news
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER card_slides_updated_at
  BEFORE UPDATE ON card_slides
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
