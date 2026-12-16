CREATE TABLE IF NOT EXISTS wanted_posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL,
  author_name TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  category TEXT NOT NULL,
  max_budget NUMERIC NOT NULL CHECK (max_budget > 0),
  location TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'fulfilled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS wanted_offers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wanted_post_id UUID NOT NULL REFERENCES wanted_posts(id) ON DELETE CASCADE,
  seller_id TEXT NOT NULL,
  seller_name TEXT NOT NULL,
  product_id TEXT,
  offered_price NUMERIC NOT NULL CHECK (offered_price > 0),
  message TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'rejected')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_wanted_posts_status_created_at
  ON wanted_posts (status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_wanted_offers_post_id_created_at
  ON wanted_offers (wanted_post_id, created_at DESC);
