CREATE TABLE IF NOT EXISTS buyer_product_history (
  id BIGSERIAL PRIMARY KEY,
  user_id TEXT NOT NULL,
  product_id TEXT NOT NULL,
  activity_type TEXT NOT NULL CHECK (activity_type IN ('viewed', 'purchased')),
  product_snapshot JSONB NOT NULL,
  quantity INT NOT NULL DEFAULT 1 CHECK (quantity >= 1),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, product_id, activity_type)
);
