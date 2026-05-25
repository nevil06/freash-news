-- ═══════════════════════════════════════════════════════════
-- TAZA KHABAR 2.0 — Complete Database Schema
-- Run this ONCE in Supabase SQL Editor
-- ═══════════════════════════════════════════════════════════

-- Step 1: Enable required extensions
CREATE EXTENSION IF NOT EXISTS "vector";       -- For text embeddings (deduplication)
CREATE EXTENSION IF NOT EXISTS "pg_trgm";      -- For text search (fuzzy matching)

-- ═══════════════════════════════════════════════════════════
-- PROFILES (extends auth.users)
-- ═══════════════════════════════════════════════════════════
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL DEFAULT '',
  language_preference TEXT NOT NULL DEFAULT 'english',
  interests TEXT[] NOT NULL DEFAULT '{}',
  phone_number TEXT UNIQUE,
  whatsapp_opt_in BOOLEAN NOT NULL DEFAULT false,
  email_digest_opt_in BOOLEAN NOT NULL DEFAULT false,
  subscription_tier TEXT NOT NULL DEFAULT 'free' 
    CHECK (subscription_tier IN ('free', 'pro', 'premium')),
  onboarding_completed BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Auto-create a profile when a new user signs up
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO profiles (id, full_name)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', '')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- ═══════════════════════════════════════════════════════════
-- ARTICLE CLUSTERS (deduplicated event groups)
-- ═══════════════════════════════════════════════════════════
CREATE TABLE article_clusters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  representative_title TEXT NOT NULL,
  article_count INTEGER NOT NULL DEFAULT 1,
  category TEXT,
  credibility_score INTEGER NOT NULL DEFAULT 0 CHECK (credibility_score BETWEEN 0 AND 100),
  is_summarized BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ═══════════════════════════════════════════════════════════
-- ARTICLES (raw fetched articles)
-- ═══════════════════════════════════════════════════════════
CREATE TABLE articles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source_name TEXT NOT NULL,
  source_url TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  description TEXT,
  content TEXT,
  image_url TEXT,
  author TEXT,
  category TEXT,
  published_at TIMESTAMPTZ,
  fetched_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  embedding vector(768),
  cluster_id UUID REFERENCES article_clusters(id) ON DELETE SET NULL,
  is_processed BOOLEAN NOT NULL DEFAULT false
);

-- Index for fast embedding similarity search
CREATE INDEX ON articles USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100);

-- Index for finding unprocessed articles
CREATE INDEX idx_articles_unprocessed ON articles (is_processed) WHERE is_processed = false;

-- ═══════════════════════════════════════════════════════════
-- SUMMARIES (AI-generated, one per cluster)
-- ═══════════════════════════════════════════════════════════
CREATE TABLE summaries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cluster_id UUID NOT NULL UNIQUE REFERENCES article_clusters(id) ON DELETE CASCADE,
  headline TEXT NOT NULL,
  summary TEXT NOT NULL,
  why_it_matters TEXT,
  sentiment TEXT CHECK (sentiment IN ('positive', 'negative', 'neutral', 'mixed')),
  bias_flag BOOLEAN NOT NULL DEFAULT false,
  tags TEXT[] NOT NULL DEFAULT '{}',
  sources TEXT[] NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ═══════════════════════════════════════════════════════════
-- TRANSLATIONS (per language per summary)
-- ═══════════════════════════════════════════════════════════
CREATE TABLE translations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  summary_id UUID NOT NULL REFERENCES summaries(id) ON DELETE CASCADE,
  language TEXT NOT NULL,
  headline TEXT NOT NULL,
  summary TEXT NOT NULL,
  why_it_matters TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (summary_id, language)
);

-- ═══════════════════════════════════════════════════════════
-- USER READING HISTORY
-- ═══════════════════════════════════════════════════════════
CREATE TABLE user_reading_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  cluster_id UUID NOT NULL REFERENCES article_clusters(id) ON DELETE CASCADE,
  read_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  reading_time_seconds INTEGER,
  source_page TEXT
);

CREATE INDEX idx_reading_history_user ON user_reading_history (user_id, read_at DESC);

-- ═══════════════════════════════════════════════════════════
-- SUBSCRIPTIONS (Razorpay tracking)
-- ═══════════════════════════════════════════════════════════
CREATE TABLE subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES profiles(id) ON DELETE CASCADE,
  razorpay_subscription_id TEXT UNIQUE,
  razorpay_plan_id TEXT,
  status TEXT NOT NULL DEFAULT 'inactive' 
    CHECK (status IN ('active', 'inactive', 'cancelled', 'expired')),
  current_period_start TIMESTAMPTZ,
  current_period_end TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ═══════════════════════════════════════════════════════════
-- STOCK WATCHLIST
-- ═══════════════════════════════════════════════════════════
CREATE TABLE stock_watchlist (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  ticker TEXT NOT NULL,
  company_name TEXT NOT NULL,
  added_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, ticker)
);

-- ═══════════════════════════════════════════════════════════
-- STOCK PRICES (cached)
-- ═══════════════════════════════════════════════════════════
CREATE TABLE stock_prices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticker TEXT NOT NULL,
  price DECIMAL(12, 2) NOT NULL,
  change_percent DECIMAL(6, 2),
  volume BIGINT,
  fetched_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_stock_prices_ticker ON stock_prices (ticker, fetched_at DESC);

-- ═══════════════════════════════════════════════════════════
-- ANALYTICS EVENTS
-- ═══════════════════════════════════════════════════════════
CREATE TABLE analytics_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  event_type TEXT NOT NULL,
  event_data JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_analytics_events_type ON analytics_events (event_type, created_at DESC);

-- ═══════════════════════════════════════════════════════════
-- HELPER: Auto-update `updated_at` columns
-- ═══════════════════════════════════════════════════════════
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON profiles FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE OR REPLACE TRIGGER update_clusters_updated_at
  BEFORE UPDATE ON article_clusters FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE OR REPLACE TRIGGER update_subscriptions_updated_at
  BEFORE UPDATE ON subscriptions FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ═══════════════════════════════════════════════════════════
-- ROW LEVEL SECURITY POLICIES
-- ═══════════════════════════════════════════════════════════

-- Enable RLS on ALL tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE articles ENABLE ROW LEVEL SECURITY;
ALTER TABLE article_clusters ENABLE ROW LEVEL SECURITY;
ALTER TABLE summaries ENABLE ROW LEVEL SECURITY;
ALTER TABLE translations ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_reading_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE stock_watchlist ENABLE ROW LEVEL SECURITY;
ALTER TABLE stock_prices ENABLE ROW LEVEL SECURITY;
ALTER TABLE analytics_events ENABLE ROW LEVEL SECURITY;

-- ───────────────────────────────────────
-- PROFILES: Users can read/update only their own profile
-- ───────────────────────────────────────
CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  USING (auth.uid() = id);

-- ───────────────────────────────────────
-- ARTICLES: Everyone can read (public news), only service role can insert
-- ───────────────────────────────────────
CREATE POLICY "Anyone can read articles"
  ON articles FOR SELECT
  TO authenticated, anon
  USING (true);

-- ───────────────────────────────────────
-- ARTICLE CLUSTERS: Everyone can read
-- ───────────────────────────────────────
CREATE POLICY "Anyone can read clusters"
  ON article_clusters FOR SELECT
  TO authenticated, anon
  USING (true);

-- ───────────────────────────────────────
-- SUMMARIES: Everyone can read
-- ───────────────────────────────────────
CREATE POLICY "Anyone can read summaries"
  ON summaries FOR SELECT
  TO authenticated, anon
  USING (true);

-- ───────────────────────────────────────
-- TRANSLATIONS: Everyone can read
-- ───────────────────────────────────────
CREATE POLICY "Anyone can read translations"
  ON translations FOR SELECT
  TO authenticated, anon
  USING (true);

-- ───────────────────────────────────────
-- USER READING HISTORY: Users can read/write only their own
-- ───────────────────────────────────────
CREATE POLICY "Users can view own reading history"
  ON user_reading_history FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own reading history"
  ON user_reading_history FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- ───────────────────────────────────────
-- SUBSCRIPTIONS: Users can read only their own
-- ───────────────────────────────────────
CREATE POLICY "Users can view own subscription"
  ON subscriptions FOR SELECT
  USING (auth.uid() = user_id);

-- ───────────────────────────────────────
-- STOCK WATCHLIST: Users can manage only their own
-- ───────────────────────────────────────
CREATE POLICY "Users can view own watchlist"
  ON stock_watchlist FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can add to own watchlist"
  ON stock_watchlist FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can remove from own watchlist"
  ON stock_watchlist FOR DELETE
  USING (auth.uid() = user_id);

-- ───────────────────────────────────────
-- STOCK PRICES: Everyone can read (public data)
-- ───────────────────────────────────────
CREATE POLICY "Anyone can read stock prices"
  ON stock_prices FOR SELECT
  TO authenticated, anon
  USING (true);

-- ───────────────────────────────────────
-- ANALYTICS: Users can insert their own, only service role can read all
-- ───────────────────────────────────────
CREATE POLICY "Users can insert own analytics"
  ON analytics_events FOR INSERT
  WITH CHECK (auth.uid() = user_id OR user_id IS NULL);

-- ═══════════════════════════════════════════════════════════
-- VECTOR SEARCH HELPER FUNCTION
-- ═══════════════════════════════════════════════════════════
CREATE OR REPLACE FUNCTION find_similar_articles(
  query_embedding vector(768),
  similarity_threshold float DEFAULT 0.85,
  match_count int DEFAULT 20
)
RETURNS TABLE (
  id uuid,
  title text,
  source_name text,
  cluster_id uuid,
  similarity float
)
LANGUAGE sql STABLE
AS $$
  SELECT
    articles.id,
    articles.title,
    articles.source_name,
    articles.cluster_id,
    1 - (articles.embedding <=> query_embedding) AS similarity
  FROM articles
  WHERE
    articles.embedding IS NOT NULL
    AND 1 - (articles.embedding <=> query_embedding) > similarity_threshold
  ORDER BY articles.embedding <=> query_embedding
  LIMIT match_count;
$$;
