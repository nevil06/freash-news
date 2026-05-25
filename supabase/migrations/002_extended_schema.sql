-- ═══════════════════════════════════════════════════════════
-- TAZA KHABAR 2.0 — Migration 002: Stocks, Chat, Verification, Recommendations
-- Run this in Supabase SQL Editor AFTER 001_initial_schema.sql
-- ═══════════════════════════════════════════════════════════

-- ═══════════════════════════════════════════════════════════
-- STOCKS (full stock data with AI explanation)
-- ═══════════════════════════════════════════════════════════
CREATE TABLE IF NOT EXISTS stocks (
  ticker TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  exchange TEXT DEFAULT 'NSE',
  current_price DECIMAL(12, 2),
  change_percent DECIMAL(6, 2),
  open_price DECIMAL(12, 2),
  high_price DECIMAL(12, 2),
  low_price DECIMAL(12, 2),
  volume BIGINT,
  market_cap BIGINT,
  ai_explanation TEXT,
  explanation_updated_at TIMESTAMPTZ,
  last_updated TIMESTAMPTZ DEFAULT now()
);

-- ═══════════════════════════════════════════════════════════
-- STOCK HISTORY (price candles for sparklines)
-- ═══════════════════════════════════════════════════════════
CREATE TABLE IF NOT EXISTS stock_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticker TEXT NOT NULL REFERENCES stocks(ticker) ON DELETE CASCADE,
  price DECIMAL(12, 2) NOT NULL,
  volume BIGINT,
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_stock_history_ticker 
  ON stock_history (ticker, recorded_at DESC);

-- ═══════════════════════════════════════════════════════════
-- STOCK ALERTS (user-defined price alerts)
-- ═══════════════════════════════════════════════════════════
CREATE TABLE IF NOT EXISTS stock_alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  ticker TEXT NOT NULL,
  alert_type TEXT NOT NULL CHECK (alert_type IN ('above', 'below', 'change_percent')),
  target_value DECIMAL(12, 2) NOT NULL,
  is_triggered BOOLEAN NOT NULL DEFAULT false,
  triggered_at TIMESTAMPTZ,
  notification_channel TEXT[] DEFAULT '{push}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_alerts_untriggered 
  ON stock_alerts (is_triggered) WHERE is_triggered = false;

-- ═══════════════════════════════════════════════════════════
-- CHAT SESSIONS (AI stock chatbot)
-- ═══════════════════════════════════════════════════════════
CREATE TABLE IF NOT EXISTS chat_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  messages JSONB NOT NULL DEFAULT '[]',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  query_count_today INTEGER NOT NULL DEFAULT 0,
  last_query_date DATE NOT NULL DEFAULT CURRENT_DATE
);

-- ═══════════════════════════════════════════════════════════
-- NEWS SOURCES (tiered source registry for verification)
-- ═══════════════════════════════════════════════════════════
CREATE TABLE IF NOT EXISTS news_sources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  base_url TEXT,
  rss_url TEXT,
  scrape_url TEXT,
  reliability_tier INTEGER NOT NULL CHECK (reliability_tier BETWEEN 1 AND 3),
  country TEXT DEFAULT 'IN',
  category TEXT[] DEFAULT '{}',
  scrape_method TEXT CHECK (scrape_method IN ('rss', 'playwright', 'newspaper3k')),
  last_scraped_at TIMESTAMPTZ,
  is_active BOOLEAN NOT NULL DEFAULT true
);

-- ═══════════════════════════════════════════════════════════
-- USER INTERACTIONS (implicit feedback for recommendations)
-- ═══════════════════════════════════════════════════════════
CREATE TABLE IF NOT EXISTS user_interactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  article_id UUID NOT NULL REFERENCES articles(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL CHECK (event_type IN ('view', 'read', 'share', 'save', 'skip')),
  weight INTEGER NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  session_id TEXT
);

CREATE INDEX IF NOT EXISTS idx_interactions_user 
  ON user_interactions (user_id, created_at DESC);

-- ═══════════════════════════════════════════════════════════
-- RECOMMENDATION CACHE
-- ═══════════════════════════════════════════════════════════
CREATE TABLE IF NOT EXISTS recommendation_cache (
  user_id UUID PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
  article_ids JSONB NOT NULL DEFAULT '[]',
  computed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (now() + interval '15 minutes')
);

-- ═══════════════════════════════════════════════════════════
-- ALTER EXISTING TABLES (add verification columns)
-- ═══════════════════════════════════════════════════════════
ALTER TABLE articles ADD COLUMN IF NOT EXISTS verification_score INTEGER DEFAULT 0;
ALTER TABLE articles ADD COLUMN IF NOT EXISTS fake_news_risk_score INTEGER DEFAULT 0;
ALTER TABLE articles ADD COLUMN IF NOT EXISTS scrape_method TEXT;
ALTER TABLE articles ADD COLUMN IF NOT EXISTS source_id UUID REFERENCES news_sources(id);

ALTER TABLE article_clusters ADD COLUMN IF NOT EXISTS has_contradiction BOOLEAN DEFAULT false;
ALTER TABLE article_clusters ADD COLUMN IF NOT EXISTS source_tier_breakdown JSONB;

ALTER TABLE profiles ADD COLUMN IF NOT EXISTS interest_vector JSONB;

-- ═══════════════════════════════════════════════════════════
-- ROW LEVEL SECURITY
-- ═══════════════════════════════════════════════════════════

ALTER TABLE stocks ENABLE ROW LEVEL SECURITY;
ALTER TABLE stock_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE stock_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE news_sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_interactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE recommendation_cache ENABLE ROW LEVEL SECURITY;

-- Stocks: public read
CREATE POLICY "Anyone can read stocks" 
  ON stocks FOR SELECT TO authenticated, anon USING (true);

-- Stock history: public read
CREATE POLICY "Anyone can read stock history" 
  ON stock_history FOR SELECT TO authenticated, anon USING (true);

-- Stock alerts: users manage own
CREATE POLICY "Users can view own alerts"
  ON stock_alerts FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create own alerts"
  ON stock_alerts FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own alerts"
  ON stock_alerts FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own alerts"
  ON stock_alerts FOR DELETE USING (auth.uid() = user_id);

-- Chat sessions: users manage own
CREATE POLICY "Users can view own chats"
  ON chat_sessions FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create own chats"
  ON chat_sessions FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own chats"
  ON chat_sessions FOR UPDATE USING (auth.uid() = user_id);

-- News sources: public read (service role writes)
CREATE POLICY "Anyone can read news sources"
  ON news_sources FOR SELECT TO authenticated, anon USING (true);

-- User interactions: users manage own
CREATE POLICY "Users can view own interactions"
  ON user_interactions FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own interactions"
  ON user_interactions FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Recommendation cache: users read own
CREATE POLICY "Users can read own recommendations"
  ON recommendation_cache FOR SELECT USING (auth.uid() = user_id);

-- ═══════════════════════════════════════════════════════════
-- SEED NEWS SOURCES (tiered by reliability)
-- ═══════════════════════════════════════════════════════════
INSERT INTO news_sources (name, rss_url, reliability_tier, country, category, scrape_method) VALUES
  -- Tier 1 (highest credibility, weight 40 per source)
  ('Reuters', 'https://www.reutersagency.com/feed/', 1, 'US', '{world,business,politics}', 'rss'),
  ('BBC News India', 'https://feeds.bbci.co.uk/news/world/asia/india/rss.xml', 1, 'GB', '{india,world,politics}', 'rss'),
  ('The Hindu', 'https://www.thehindu.com/news/national/feeder/default.rss', 1, 'IN', '{india,politics}', 'rss'),
  ('Associated Press', 'https://rsshub.app/apnews/topics/apf-topnews', 1, 'US', '{world,politics}', 'rss'),
  
  -- Tier 2 (credible, weight 20 per source)
  ('NDTV', 'https://www.ndtv.com/rss/top-stories', 2, 'IN', '{india,politics}', 'rss'),
  ('Times of India', 'https://timesofindia.indiatimes.com/rssfeedstopstories.cms', 2, 'IN', '{india}', 'rss'),
  ('Indian Express', 'https://indianexpress.com/feed/', 2, 'IN', '{india,politics}', 'rss'),
  ('Economic Times', 'https://economictimes.indiatimes.com/rssfeedstopstories.cms', 2, 'IN', '{business,stocks}', 'rss'),
  ('Hindustan Times', 'https://www.hindustantimes.com/feeds/rss/india-news/rssfeed.xml', 2, 'IN', '{india}', 'rss'),
  ('Livemint', 'https://www.livemint.com/rss/news', 2, 'IN', '{business,stocks}', 'rss'),
  ('India Today', 'https://www.indiatoday.in/rss/home', 2, 'IN', '{india}', 'rss'),
  ('TechCrunch', 'https://techcrunch.com/feed/', 2, 'US', '{technology,startups}', 'rss'),
  ('Moneycontrol', 'https://www.moneycontrol.com/rss/latestnews.xml', 2, 'IN', '{stocks,business}', 'rss'),
  ('NDTV Sports', 'https://sports.ndtv.com/rss/all', 2, 'IN', '{sports}', 'rss'),
  ('ESPNcricinfo', 'https://www.espncricinfo.com/rss/content/story/feeds/0.xml', 2, 'IN', '{sports}', 'rss'),
  
  -- Tier 3 (supplementary, weight 5 per source)
  ('The Hacker News', 'https://feeds.feedburner.com/TheHackersNews', 3, 'US', '{technology}', 'rss'),
  ('Gadgets 360', 'https://www.gadgets360.com/rss/news', 3, 'IN', '{technology}', 'rss'),
  ('NY Times World', 'https://rss.nytimes.com/services/xml/rss/nyt/World.xml', 3, 'US', '{world}', 'rss'),
  ('BBC World', 'https://feeds.bbci.co.uk/news/world/rss.xml', 3, 'GB', '{world}', 'rss')
ON CONFLICT (name) DO NOTHING;

-- ═══════════════════════════════════════════════════════════
-- TRENDING ARTICLES HELPER FUNCTION
-- ═══════════════════════════════════════════════════════════
CREATE OR REPLACE FUNCTION get_trending_articles(
  hours_window int DEFAULT 6,
  result_limit int DEFAULT 20
)
RETURNS TABLE (
  cluster_id uuid,
  interaction_count bigint,
  recency_weight float
)
LANGUAGE sql STABLE
AS $$
  SELECT
    a.cluster_id,
    COUNT(ui.id) AS interaction_count,
    -- More recent = higher weight
    AVG(EXTRACT(EPOCH FROM (now() - ui.created_at)) / 3600.0) AS recency_weight
  FROM user_interactions ui
  JOIN articles a ON a.id = ui.article_id
  WHERE 
    ui.created_at > now() - make_interval(hours => hours_window)
    AND a.cluster_id IS NOT NULL
  GROUP BY a.cluster_id
  ORDER BY COUNT(ui.id) DESC, recency_weight ASC
  LIMIT result_limit;
$$;

-- ═══════════════════════════════════════════════════════════
-- SEED INITIAL STOCKS (popular Indian stocks)
-- ═══════════════════════════════════════════════════════════
INSERT INTO stocks (ticker, name, exchange) VALUES
  ('RELIANCE.BSE', 'Reliance Industries', 'BSE'),
  ('TCS.BSE', 'Tata Consultancy Services', 'BSE'),
  ('INFY.BSE', 'Infosys', 'BSE'),
  ('HDFCBANK.BSE', 'HDFC Bank', 'BSE'),
  ('ICICIBANK.BSE', 'ICICI Bank', 'BSE'),
  ('SBIN.BSE', 'State Bank of India', 'BSE'),
  ('ITC.BSE', 'ITC Limited', 'BSE'),
  ('BHARTIARTL.BSE', 'Bharti Airtel', 'BSE')
ON CONFLICT (ticker) DO NOTHING;
