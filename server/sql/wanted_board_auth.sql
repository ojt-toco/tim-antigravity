-- Migration: Sistem Autentikasi Mandiri (Profiles) & Integrasi Papan Dicari
-- Jalankan file ini di Supabase SQL Editor SETELAH wanted_board.sql.

-- 1. Tabel profiles terhubung ke auth.users(id)
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'buyer' CHECK (role IN ('buyer', 'seller')),
  shop_name TEXT,
  shop_city TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_profiles_role
  ON profiles (role);

-- Fungsi & trigger untuk memperbarui updated_at otomatis
CREATE OR REPLACE FUNCTION set_profiles_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION set_profiles_updated_at();

-- Trigger opsional saat user baru dibuat di auth.users agar row profiles otomatis terbuat
CREATE OR REPLACE FUNCTION handle_new_auth_user()
RETURNS TRIGGER AS $$
DECLARE
  meta_role TEXT;
  meta_name TEXT;
  meta_shop_name TEXT;
  meta_shop_city TEXT;
BEGIN
  meta_role := COALESCE(NULLIF(TRIM(NEW.raw_user_meta_data->>'role'), ''), 'buyer');
  IF meta_role NOT IN ('buyer', 'seller') THEN
    meta_role := 'buyer';
  END IF;

  meta_name := COALESCE(
    NULLIF(TRIM(NEW.raw_user_meta_data->>'full_name'), ''),
    SPLIT_PART(COALESCE(NEW.email, 'Pengguna'), '@', 1)
  );
  meta_shop_name := NULLIF(TRIM(NEW.raw_user_meta_data->>'shop_name'), '');
  meta_shop_city := NULLIF(TRIM(NEW.raw_user_meta_data->>'shop_city'), '');

  INSERT INTO public.profiles (id, full_name, role, shop_name, shop_city)
  VALUES (NEW.id, meta_name, meta_role, meta_shop_name, meta_shop_city)
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION handle_new_auth_user();

-- 2. Penyesuaian tabel wanted_posts (tetap aman untuk data existing)
ALTER TABLE wanted_posts
  ADD COLUMN IF NOT EXISTS buyer_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'open';

CREATE INDEX IF NOT EXISTS idx_wanted_posts_buyer_id
  ON wanted_posts (buyer_id);

CREATE INDEX IF NOT EXISTS idx_wanted_posts_user_id
  ON wanted_posts (user_id);

-- 3. Penyesuaian tabel wanted_offers (tetap aman untuk data existing)
ALTER TABLE wanted_offers
  ADD COLUMN IF NOT EXISTS seller_id TEXT,
  ADD COLUMN IF NOT EXISTS shop_name TEXT,
  ADD COLUMN IF NOT EXISTS shop_city TEXT,
  ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'pending';

CREATE INDEX IF NOT EXISTS idx_wanted_offers_seller_id
  ON wanted_offers (seller_id);

-- 4. Row Level Security (RLS) dasar
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE wanted_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE wanted_offers ENABLE ROW LEVEL SECURITY;

-- Policies: profiles
DROP POLICY IF EXISTS "profiles_select_public" ON profiles;
CREATE POLICY "profiles_select_public"
  ON profiles FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "profiles_insert_own" ON profiles;
CREATE POLICY "profiles_insert_own"
  ON profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_update_own" ON profiles;
CREATE POLICY "profiles_update_own"
  ON profiles FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Policies: wanted_posts
DROP POLICY IF EXISTS "wanted_posts_select_public" ON wanted_posts;
CREATE POLICY "wanted_posts_select_public"
  ON wanted_posts FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "wanted_posts_insert_auth" ON wanted_posts;
CREATE POLICY "wanted_posts_insert_auth"
  ON wanted_posts FOR INSERT
  WITH CHECK (auth.uid() = buyer_id OR auth.uid()::text = user_id);

DROP POLICY IF EXISTS "wanted_posts_update_owner" ON wanted_posts;
CREATE POLICY "wanted_posts_update_owner"
  ON wanted_posts FOR UPDATE
  USING (auth.uid() = buyer_id OR auth.uid()::text = user_id);

DROP POLICY IF EXISTS "wanted_posts_delete_owner" ON wanted_posts;
CREATE POLICY "wanted_posts_delete_owner"
  ON wanted_posts FOR DELETE
  USING (auth.uid() = buyer_id OR auth.uid()::text = user_id);

-- Policies: wanted_offers
DROP POLICY IF EXISTS "wanted_offers_select_public" ON wanted_offers;
CREATE POLICY "wanted_offers_select_public"
  ON wanted_offers FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "wanted_offers_insert_seller" ON wanted_offers;
CREATE POLICY "wanted_offers_insert_seller"
  ON wanted_offers FOR INSERT
  WITH CHECK (auth.uid()::text = seller_id);

DROP POLICY IF EXISTS "wanted_offers_update_post_owner" ON wanted_offers;
CREATE POLICY "wanted_offers_update_post_owner"
  ON wanted_offers FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM wanted_posts wp
      WHERE wp.id = wanted_post_id
        AND (wp.buyer_id = auth.uid() OR wp.user_id = auth.uid()::text)
    )
  );
