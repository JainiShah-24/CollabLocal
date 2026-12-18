/*
# CollabLocal demo tables (single-tenant, no auth)

1. Plain-English summary
   CollabLocal is a discovery platform (no user accounts in this demo). Anyone can browse
   local vendors, creators and collab posts. Visitors can add new vendor listings, collab
   posts, collab requests and reviews without signing in. This migration creates the four
   tables that hold that shared, intentionally public demo data.

2. New Tables
- `vendors`: local businesses (name, category, description, area, city, phone, instagram,
  rating, reviews, price_level, image, verified, plus, tags, open_time, informal flag).
- `collab_posts`: open requirements (title, type Barter/Paid/Hybrid, category, area,
  description, budget, poster name/role, status, request count, created_at).
- `collab_requests`: messages sent on posts/creators (post id, sender name/role, message).
- `reviews`: vendor reviews (vendor id, author, rating 1-5, text).

3. Security
- RLS is ENABLED on all four tables.
- Policies allow anon + authenticated full CRUD because this is a deliberately shared,
  no-login demo dataset (documented per policy).
- Explicit GRANTs for anon, authenticated and service_role on each table.

4. Notes
- All columns nullable-ish defaults; demo seeds optional. Existing seed data lives in the
  frontend bundle, so an empty database degrades gracefully to demo data.
*/

CREATE TABLE IF NOT EXISTS vendors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  category text NOT NULL,
  description text,
  area text,
  city text DEFAULT 'Vadodara',
  phone text,
  instagram text,
  rating numeric DEFAULT 0,
  reviews integer DEFAULT 0,
  price_level integer DEFAULT 1,
  image text,
  verified boolean DEFAULT false,
  plus boolean DEFAULT false,
  tags text[] DEFAULT '{}',
  open_time text,
  informal boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS collab_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  type text NOT NULL DEFAULT 'Barter',
  category text,
  area text,
  description text,
  budget text,
  posted_by_name text NOT NULL,
  posted_by_role text NOT NULL DEFAULT 'vendor',
  status text NOT NULL DEFAULT 'open',
  request_count integer DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS collab_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id text NOT NULL,
  from_name text NOT NULL DEFAULT 'Your Business',
  from_role text NOT NULL DEFAULT 'vendor',
  message text,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_id text NOT NULL,
  author text NOT NULL,
  rating integer DEFAULT 5,
  text text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE vendors ENABLE ROW LEVEL SECURITY;
ALTER TABLE collab_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE collab_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;

-- Shared public demo data: anyone (no login in this app) can read and write.
GRANT SELECT, INSERT, UPDATE, DELETE ON vendors TO anon, authenticated, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON collab_posts TO anon, authenticated, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON collab_requests TO anon, authenticated, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON reviews TO anon, authenticated, service_role;

DROP POLICY IF EXISTS "public_read_vendors" ON vendors;
CREATE POLICY "public_read_vendors" ON vendors FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "public_insert_vendors" ON vendors;
CREATE POLICY "public_insert_vendors" ON vendors FOR INSERT
TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "public_update_vendors" ON vendors;
CREATE POLICY "public_update_vendors" ON vendors FOR UPDATE
TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "public_delete_vendors" ON vendors;
CREATE POLICY "public_delete_vendors" ON vendors FOR DELETE
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "public_read_posts" ON collab_posts;
CREATE POLICY "public_read_posts" ON collab_posts FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "public_insert_posts" ON collab_posts;
CREATE POLICY "public_insert_posts" ON collab_posts FOR INSERT
TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "public_update_posts" ON collab_posts;
CREATE POLICY "public_update_posts" ON collab_posts FOR UPDATE
TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "public_delete_posts" ON collab_posts;
CREATE POLICY "public_delete_posts" ON collab_posts FOR DELETE
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "public_read_requests" ON collab_requests;
CREATE POLICY "public_read_requests" ON collab_requests FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "public_insert_requests" ON collab_requests;
CREATE POLICY "public_insert_requests" ON collab_requests FOR INSERT
TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "public_update_requests" ON collab_requests;
CREATE POLICY "public_update_requests" ON collab_requests FOR UPDATE
TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "public_delete_requests" ON collab_requests;
CREATE POLICY "public_delete_requests" ON collab_requests FOR DELETE
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "public_read_reviews" ON reviews;
CREATE POLICY "public_read_reviews" ON reviews FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "public_insert_reviews" ON reviews;
CREATE POLICY "public_insert_reviews" ON reviews
TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "public_update_reviews" ON reviews;
CREATE POLICY "public_update_reviews" ON reviews
TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "public_delete_reviews" ON reviews;
CREATE POLICY "public_delete_reviews" ON reviews
TO anon, authenticated USING (true);
