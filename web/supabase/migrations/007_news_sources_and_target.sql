-- settings 테이블에 타겟 독자 정보 추가
ALTER TABLE settings
  ADD COLUMN IF NOT EXISTS target_audience text,
  ADD COLUMN IF NOT EXISTS target_mindset text;

-- 뉴스소스 테이블 생성
CREATE TABLE IF NOT EXISTS news_sources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  name text NOT NULL,
  url text NOT NULL,
  category text DEFAULT 'general',
  language text DEFAULT 'ko',
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

-- RLS
ALTER TABLE news_sources ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own news sources"
  ON news_sources FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
