/*
# CollabLocal backend migration — CORRECTED, idempotent & self-contained

Run in Supabase: Dashboard -> SQL Editor -> New query -> paste this whole file -> Run.
It is safe to run more than once.

Why this version is corrected
- Creates the base marketplace tables (vendors, collab_posts, collab_requests,
  reviews) with IF NOT EXISTS BEFORE altering them, so the script no longer fails
  with "relation public.vendors does not exist" on a fresh project and works on
  an existing project too.
- Normalises legacy uuid columns that must now hold text values:
    collab_requests.post_id  ("direct" or a post id)
    reviews.vendor_id        (vendor UUID or seed id)
  Any foreign key on those columns is dropped first so the type change succeeds.
- Adds created_at to all marketplace tables (the app orders lists by created_at).
- Creates a unique index on profiles.phone even if an older profiles table existed.
- Guards boolean casts in collablocal_update_profile so bad input cannot throw.
- Re-creates demo RLS policies and grants for every marketplace table so the app's
  anon key can read/write in local-demo cloud mode.

Objects
1. Marketplace tables + CollabLocal columns (vendors, collab_posts, collab_requests, reviews).
2. creators table.
3. profiles + otp_challenges (private, RPC-only).
4. RPCs used by the React app:
   collablocal_backend_status, collablocal_send_otp, collablocal_verify_otp,
   collablocal_update_profile.
   (collablocal_profile_json is an internal helper and is NOT executable by anon.)
5. Permissive demo RLS policies + grants on the public marketplace tables.

Demo OTP
- There is no SMS provider in this build. collablocal_send_otp returns the 6-digit
  code as `devOtp` so the UI can show the on-screen "Demo SMS" card / Autofill.
  For production, send the code through Twilio/MSG91 in the FastAPI backend or an
  Edge Function and stop returning devOtp.

Security model
- profiles and otp_challenges have RLS enabled and NO anon/authenticated policies:
  they are only reachable through the SECURITY DEFINER RPCs below.
- Marketplace tables keep public read/write policies for this hackathon demo.
  Before production, move writes behind Supabase Auth + ownership policies or the
  FastAPI backend (which uses the service-role key server-side only).
*/

-- ---------------------------------------------------------------------------
-- 1. Base marketplace tables (create if missing) + CollabLocal columns
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.vendors (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  owner_user_id uuid,
  name text NOT NULL,
  category text NOT NULL DEFAULT 'Street Food',
  description text NOT NULL DEFAULT '',
  area text NOT NULL DEFAULT 'Vadodara',
  landmark text,
  google_address text,
  google_place_id text,
  latitude double precision,
  longitude double precision,
  google_maps_url text,
  address_source text,
  city text NOT NULL DEFAULT 'Vadodara',
  phone text NOT NULL DEFAULT '',
  whatsapp boolean NOT NULL DEFAULT false,
  instagram text,
  rating numeric NOT NULL DEFAULT 0,
  reviews integer NOT NULL DEFAULT 0,
  price_level integer NOT NULL DEFAULT 2,
  image text NOT NULL DEFAULT '',
  gallery text[] NOT NULL DEFAULT '{}',
  verified boolean NOT NULL DEFAULT false,
  verification_level text,
  plus boolean NOT NULL DEFAULT false,
  plan text NOT NULL DEFAULT 'free',
  tags text[] NOT NULL DEFAULT '{}',
  open_time text NOT NULL DEFAULT '',
  hours jsonb NOT NULL DEFAULT '[]'::jsonb,
  informal boolean NOT NULL DEFAULT false,
  vendor_type text,
  offers jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.collab_posts (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  title text NOT NULL,
  type text NOT NULL DEFAULT 'Barter',
  category text NOT NULL DEFAULT 'Street Food',
  area text NOT NULL DEFAULT 'Vadodara',
  description text NOT NULL DEFAULT '',
  budget text,
  posted_by_id text,
  posted_by_name text NOT NULL DEFAULT '',
  posted_by_role text NOT NULL DEFAULT 'vendor',
  status text NOT NULL DEFAULT 'open',
  request_count integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.collab_requests (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  post_id text NOT NULL DEFAULT 'direct',
  direction text NOT NULL DEFAULT 'post_reply',
  from_id text NOT NULL DEFAULT '',
  from_name text NOT NULL DEFAULT '',
  from_role text NOT NULL DEFAULT 'vendor',
  to_id text NOT NULL DEFAULT '',
  to_name text NOT NULL DEFAULT '',
  to_role text NOT NULL DEFAULT 'creator',
  collab_type text NOT NULL DEFAULT 'Barter',
  budget_or_offer text,
  message text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'pending',
  vendor_reviewed boolean NOT NULL DEFAULT false,
  creator_reviewed boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.reviews (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  vendor_id text NOT NULL DEFAULT '',
  target_id text,
  target_type text NOT NULL DEFAULT 'vendor',
  author text NOT NULL DEFAULT '',
  author_role text,
  rating numeric NOT NULL DEFAULT 5,
  text text NOT NULL DEFAULT '',
  collab_id text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Add every CollabLocal column that may be missing on pre-existing tables.
ALTER TABLE public.vendors
  ADD COLUMN IF NOT EXISTS owner_user_id uuid,
  ADD COLUMN IF NOT EXISTS landmark text,
  ADD COLUMN IF NOT EXISTS whatsapp boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS verification_level text,
  ADD COLUMN IF NOT EXISTS plan text NOT NULL DEFAULT 'free',
  ADD COLUMN IF NOT EXISTS vendor_type text,
  ADD COLUMN IF NOT EXISTS gallery text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS offers jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS google_address text,
  ADD COLUMN IF NOT EXISTS google_place_id text,
  ADD COLUMN IF NOT EXISTS latitude double precision,
  ADD COLUMN IF NOT EXISTS longitude double precision,
  ADD COLUMN IF NOT EXISTS google_maps_url text,
  ADD COLUMN IF NOT EXISTS address_source text,
  ADD COLUMN IF NOT EXISTS hours jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

ALTER TABLE public.collab_posts
  ADD COLUMN IF NOT EXISTS posted_by_id text,
  ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

ALTER TABLE public.collab_requests
  ADD COLUMN IF NOT EXISTS post_id text NOT NULL DEFAULT 'direct',
  ADD COLUMN IF NOT EXISTS from_name text,
  ADD COLUMN IF NOT EXISTS from_role text,
  ADD COLUMN IF NOT EXISTS message text,
  ADD COLUMN IF NOT EXISTS direction text NOT NULL DEFAULT 'post_reply',
  ADD COLUMN IF NOT EXISTS from_id text,
  ADD COLUMN IF NOT EXISTS to_id text,
  ADD COLUMN IF NOT EXISTS to_name text,
  ADD COLUMN IF NOT EXISTS to_role text,
  ADD COLUMN IF NOT EXISTS collab_type text NOT NULL DEFAULT 'Barter',
  ADD COLUMN IF NOT EXISTS budget_or_offer text,
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS vendor_reviewed boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS creator_reviewed boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

ALTER TABLE public.reviews
  ADD COLUMN IF NOT EXISTS target_id text,
  ADD COLUMN IF NOT EXISTS target_type text NOT NULL DEFAULT 'vendor',
  ADD COLUMN IF NOT EXISTS author_role text,
  ADD COLUMN IF NOT EXISTS collab_id text,
  ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now();

UPDATE public.reviews
SET target_id = vendor_id
WHERE target_id IS NULL;

-- Convert legacy uuid columns to text where the app now stores non-uuid values
-- ('direct' for direct collab requests). Dependent FKs are dropped first.
DO $$
DECLARE
  con record;
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'collab_requests'
      AND column_name = 'post_id' AND data_type = 'uuid'
  ) THEN
    FOR con IN
      SELECT c.conname
      FROM pg_constraint c
      WHERE c.conrelid = 'public.collab_requests'::regclass
        AND c.contype = 'f'
        AND EXISTS (
          SELECT 1
          FROM unnest(c.conkey) AS k(attnum)
          JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = k.attnum
          WHERE a.attname = 'post_id'
        )
    LOOP
      EXECUTE format('ALTER TABLE public.collab_requests DROP CONSTRAINT %I', con.conname);
    END LOOP;
    ALTER TABLE public.collab_requests ALTER COLUMN post_id TYPE text USING post_id::text;
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'reviews'
      AND column_name = 'vendor_id' AND data_type = 'uuid'
  ) THEN
    FOR con IN
      SELECT c.conname
      FROM pg_constraint c
      WHERE c.conrelid = 'public.reviews'::regclass
        AND c.contype = 'f'
        AND EXISTS (
          SELECT 1
          FROM unnest(c.conkey) AS k(attnum)
          JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = k.attnum
          WHERE a.attname = 'vendor_id'
        )
    LOOP
      EXECUTE format('ALTER TABLE public.reviews DROP CONSTRAINT %I', con.conname);
    END LOOP;
    ALTER TABLE public.reviews ALTER COLUMN vendor_id TYPE text USING vendor_id::text;
  END IF;
END $$;

-- ---------------------------------------------------------------------------
-- 2. Creators / influencers table
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.creators (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  owner_user_id uuid,
  name text NOT NULL,
  niche text NOT NULL DEFAULT 'Lifestyle & Home',
  followers integer NOT NULL DEFAULT 0,
  engagement numeric NOT NULL DEFAULT 0,
  avg_views text,
  area text NOT NULL DEFAULT 'Vadodara',
  instagram text NOT NULL DEFAULT '',
  facebook text,
  youtube text,
  phone text,
  image text NOT NULL DEFAULT '',
  bio text NOT NULL DEFAULT '',
  growth_pitch text,
  charges text,
  collab_types text[] NOT NULL DEFAULT '{}',
  collabs_done integer NOT NULL DEFAULT 0,
  rating numeric DEFAULT 0,
  review_count integer DEFAULT 0,
  metrics_self_reported boolean NOT NULL DEFAULT true,
  categories text[] NOT NULL DEFAULT '{}',
  plan text NOT NULL DEFAULT 'starter',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.creators
  ADD COLUMN IF NOT EXISTS owner_user_id uuid,
  ADD COLUMN IF NOT EXISTS facebook text,
  ADD COLUMN IF NOT EXISTS youtube text,
  ADD COLUMN IF NOT EXISTS plan text NOT NULL DEFAULT 'starter',
  ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

-- ---------------------------------------------------------------------------
-- 3. Registration-first account tables (private, RPC-only)
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  phone text NOT NULL,
  name text NOT NULL,
  role text NOT NULL CHECK (role IN ('consumer', 'vendor', 'creator')),
  area text NOT NULL DEFAULT 'Alkapuri',
  verified boolean NOT NULL DEFAULT true,
  consumer_pass boolean NOT NULL DEFAULT false,
  unlocked_vendor_ids text[] NOT NULL DEFAULT '{}',
  saved_vendor_ids text[] NOT NULL DEFAULT '{}',
  vendor_id text,
  creator_id text,
  profile_complete boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Ensures ON CONFLICT (phone) works even if an older profiles table existed.
CREATE UNIQUE INDEX IF NOT EXISTS profiles_phone_uidx ON public.profiles (phone);

CREATE TABLE IF NOT EXISTS public.otp_challenges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  phone text NOT NULL,
  purpose text NOT NULL CHECK (purpose IN ('signup', 'login')),
  role text,
  name text,
  area text,
  code_hash text NOT NULL,
  attempts integer NOT NULL DEFAULT 0,
  consumed boolean NOT NULL DEFAULT false,
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '5 minutes'),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS otp_challenges_phone_idx ON public.otp_challenges (phone);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.otp_challenges ENABLE ROW LEVEL SECURITY;

-- No policies on purpose: direct anon/authenticated access is denied.
REVOKE ALL ON TABLE public.profiles FROM anon, authenticated;
REVOKE ALL ON TABLE public.otp_challenges FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.profiles TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.otp_challenges TO service_role;

-- ---------------------------------------------------------------------------
-- 4. RPCs used directly by the React app (and by the FastAPI backend)
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.collablocal_backend_status()
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT jsonb_build_object(
    'ok', true,
    'version', 4,
    'otpMode', 'demo',
    'features', jsonb_build_array('otp', 'profiles', 'creators', 'vendors', 'collabs', 'reviews', 'delete-account', 'get-profile')
  );
$$;

-- Session restore: returns the fresh profile for a cached user id so a page
-- refresh keeps the member signed in (and a deleted account cannot stay in).
CREATE OR REPLACE FUNCTION public.collablocal_get_profile(p_user_id text)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  p public.profiles%rowtype;
BEGIN
  SELECT * INTO p
  FROM public.profiles
  WHERE id::text = btrim(coalesce(p_user_id, ''));

  IF p.id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Account not found.');
  END IF;

  RETURN jsonb_build_object('ok', true, 'account', public.collablocal_profile_json(p));
END;
$$;

CREATE OR REPLACE FUNCTION public.collablocal_profile_json(p public.profiles)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT jsonb_build_object(
    'id', p.id,
    'name', p.name,
    'phone', p.phone,
    'role', p.role,
    'area', p.area,
    'verified', p.verified,
    'consumerPass', p.consumer_pass,
    'unlockedVendorIds', to_jsonb(p.unlocked_vendor_ids),
    'savedVendorIds', to_jsonb(p.saved_vendor_ids),
    'vendorId', p.vendor_id,
    'creatorId', p.creator_id,
    'profileComplete', p.profile_complete,
    'createdAt', p.created_at
  );
$$;

CREATE OR REPLACE FUNCTION public.collablocal_send_otp(
  p_phone text,
  p_purpose text,
  p_role text DEFAULT NULL,
  p_name text DEFAULT NULL,
  p_area text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_phone text;
  v_purpose text := lower(btrim(coalesce(p_purpose, '')));
  v_code text;
  v_id uuid := gen_random_uuid();
  v_role text;
  v_name text;
  v_area text;
  v_existing public.profiles%rowtype;
BEGIN
  v_phone := right(regexp_replace(coalesce(p_phone, ''), '\D', '', 'g'), 10);

  IF v_phone !~ '^[6-9][0-9]{9}$' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Enter a valid 10-digit Indian mobile number.');
  END IF;

  IF v_purpose NOT IN ('signup', 'login') THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Invalid verification request.');
  END IF;

  SELECT * INTO v_existing FROM public.profiles WHERE phone = v_phone;

  IF v_purpose = 'signup' THEN
    IF v_existing.id IS NOT NULL THEN
      RETURN jsonb_build_object(
        'ok', false,
        'error', 'This mobile number is already registered. One number can hold only one role - please log in instead.'
      );
    END IF;

    v_role := coalesce(nullif(btrim(coalesce(p_role, '')), ''), 'consumer');
    IF v_role NOT IN ('consumer', 'vendor', 'creator') THEN
      RETURN jsonb_build_object('ok', false, 'error', 'Choose a valid registration type.');
    END IF;

    v_name := btrim(coalesce(p_name, ''));
    IF length(v_name) < 2 THEN
      RETURN jsonb_build_object('ok', false, 'error', 'Please enter your full name.');
    END IF;

    v_area := coalesce(nullif(btrim(coalesce(p_area, '')), ''), 'Alkapuri');
  ELSE
    IF v_existing.id IS NULL THEN
      RETURN jsonb_build_object('ok', false, 'error', 'No account found for this number. Please register first.');
    END IF;
    v_role := v_existing.role;
    v_name := v_existing.name;
    v_area := v_existing.area;
  END IF;

  -- Keep only the newest challenge active for this phone + purpose.
  UPDATE public.otp_challenges
  SET consumed = true
  WHERE phone = v_phone AND purpose = v_purpose AND consumed = false;

  v_code := lpad((floor(random() * 900000) + 100000)::int::text, 6, '0');

  INSERT INTO public.otp_challenges (id, phone, purpose, role, name, area, code_hash)
  VALUES (v_id, v_phone, v_purpose, v_role, v_name, v_area, md5(v_id::text || ':' || v_code));

  -- Demo mode only: the UI displays this code in a "Demo SMS" card.
  RETURN jsonb_build_object(
    'ok', true,
    'challengeId', v_id,
    'devOtp', v_code,
    'expiresInSeconds', 300
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.collablocal_verify_otp(
  p_challenge_id uuid,
  p_code text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  c public.otp_challenges%rowtype;
  p public.profiles%rowtype;
  v_code text := regexp_replace(coalesce(p_code, ''), '\D', '', 'g');
BEGIN
  SELECT * INTO c
  FROM public.otp_challenges
  WHERE id = p_challenge_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Verification session not found. Please request a new OTP.');
  END IF;

  IF c.consumed THEN
    RETURN jsonb_build_object('ok', false, 'error', 'This OTP was already used. Please request a new one.');
  END IF;

  IF c.expires_at < now() THEN
    RETURN jsonb_build_object('ok', false, 'error', 'This OTP has expired. Please resend a new code.');
  END IF;

  IF c.attempts >= 5 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Too many incorrect attempts. Please resend a new OTP.');
  END IF;

  IF c.code_hash <> md5(c.id::text || ':' || v_code) THEN
    UPDATE public.otp_challenges SET attempts = attempts + 1 WHERE id = c.id;
    RETURN jsonb_build_object('ok', false, 'error', 'Incorrect OTP. Please check the code and try again.');
  END IF;

  UPDATE public.otp_challenges SET consumed = true WHERE id = c.id;

  IF c.purpose = 'signup' THEN
    INSERT INTO public.profiles (phone, name, role, area, profile_complete)
    VALUES (c.phone, c.name, c.role, c.area, c.role = 'consumer')
    ON CONFLICT (phone) DO NOTHING
    RETURNING * INTO p;

    IF p.id IS NULL THEN
      RETURN jsonb_build_object(
        'ok', false,
        'error', 'This mobile number is already registered. One number can hold only one role - please log in instead.'
      );
    END IF;
  ELSE
    SELECT * INTO p FROM public.profiles WHERE phone = c.phone;
    IF p.id IS NULL THEN
      RETURN jsonb_build_object('ok', false, 'error', 'No account found for this number. Please register first.');
    END IF;
  END IF;

  RETURN jsonb_build_object('ok', true, 'account', public.collablocal_profile_json(p));
END;
$$;

CREATE OR REPLACE FUNCTION public.collablocal_update_profile(
  p_user_id uuid,
  p_patch jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_patch jsonb := coalesce(p_patch, '{}'::jsonb);
  p public.profiles%rowtype;
BEGIN
  UPDATE public.profiles
  SET
    name = CASE
      WHEN nullif(btrim(coalesce(v_patch->>'name', '')), '') IS NOT NULL THEN btrim(v_patch->>'name')
      ELSE name
    END,
    area = CASE
      WHEN nullif(btrim(coalesce(v_patch->>'area', '')), '') IS NOT NULL THEN btrim(v_patch->>'area')
      ELSE area
    END,
    consumer_pass = CASE
      WHEN v_patch ? 'consumerPass'
        AND lower(coalesce(v_patch->>'consumerPass', '')) IN ('true', 'false')
        THEN (v_patch->>'consumerPass')::boolean
      ELSE consumer_pass
    END,
    unlocked_vendor_ids = CASE
      WHEN jsonb_typeof(v_patch->'unlockedVendorIds') = 'array'
        THEN ARRAY(SELECT jsonb_array_elements_text(v_patch->'unlockedVendorIds'))
      ELSE unlocked_vendor_ids
    END,
    saved_vendor_ids = CASE
      WHEN jsonb_typeof(v_patch->'savedVendorIds') = 'array'
        THEN ARRAY(SELECT jsonb_array_elements_text(v_patch->'savedVendorIds'))
      ELSE saved_vendor_ids
    END,
    vendor_id = CASE
      WHEN v_patch ? 'vendorId' THEN nullif(v_patch->>'vendorId', '')
      ELSE vendor_id
    END,
    creator_id = CASE
      WHEN v_patch ? 'creatorId' THEN nullif(v_patch->>'creatorId', '')
      ELSE creator_id
    END,
    profile_complete = CASE
      WHEN v_patch ? 'profileComplete'
        AND lower(coalesce(v_patch->>'profileComplete', '')) IN ('true', 'false')
        THEN (v_patch->>'profileComplete')::boolean
      ELSE profile_complete
    END,
    updated_at = now()
  WHERE id = p_user_id
  RETURNING * INTO p;

  IF p.id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Profile not found.');
  END IF;

  RETURN jsonb_build_object('ok', true, 'account', public.collablocal_profile_json(p));
END;
$$;

-- Permanent exit: deletes the registered account and all rows linked to it.
-- Used by the "Yes, delete & exit" button (direct anon key) and mirrored by
-- DELETE /api/profiles/{user_id} in the FastAPI backend.
CREATE OR REPLACE FUNCTION public.collablocal_delete_account(p_user_id text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_profile public.profiles%rowtype;
  v_ids text[];
BEGIN
  SELECT * INTO v_profile
  FROM public.profiles
  WHERE id::text = btrim(coalesce(p_user_id, ''));

  IF v_profile.id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Account not found.');
  END IF;

  v_ids := array_remove(
    ARRAY[NULLIF(v_profile.vendor_id, ''), NULLIF(v_profile.creator_id, '')],
    NULL
  );

  DELETE FROM public.collab_requests
  WHERE from_id = ANY(v_ids) OR to_id = ANY(v_ids);

  DELETE FROM public.collab_posts
  WHERE posted_by_id = v_profile.id::text;

  DELETE FROM public.reviews
  WHERE target_id = ANY(v_ids);

  DELETE FROM public.vendors
  WHERE id = ANY(v_ids) OR owner_user_id::text = v_profile.id::text;

  DELETE FROM public.creators
  WHERE id = ANY(v_ids) OR owner_user_id::text = v_profile.id::text;

  DELETE FROM public.otp_challenges
  WHERE phone = v_profile.phone;

  DELETE FROM public.profiles
  WHERE id = v_profile.id;

  RETURN jsonb_build_object('ok', true, 'deletedUserId', v_profile.id);
END;
$$;

-- ---------------------------------------------------------------------------
-- 5. Marketplace grants + permissive demo RLS policies
-- ---------------------------------------------------------------------------

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.creators TO anon, authenticated, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.vendors TO anon, authenticated, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.collab_posts TO anon, authenticated, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.collab_requests TO anon, authenticated, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.reviews TO anon, authenticated, service_role;

ALTER TABLE public.creators ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vendors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.collab_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.collab_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;

-- Drop policy names used by the earlier draft of this migration.
DROP POLICY IF EXISTS "public_read_creators" ON public.creators;
DROP POLICY IF EXISTS "public_insert_creators" ON public.creators;
DROP POLICY IF EXISTS "public_update_creators" ON public.creators;
DROP POLICY IF EXISTS "public_delete_creators" ON public.creators;

DROP POLICY IF EXISTS "collablocal_demo_all_creators" ON public.creators;
CREATE POLICY "collablocal_demo_all_creators" ON public.creators
  FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "collablocal_demo_all_vendors" ON public.vendors;
CREATE POLICY "collablocal_demo_all_vendors" ON public.vendors
  FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "collablocal_demo_all_collab_posts" ON public.collab_posts;
CREATE POLICY "collablocal_demo_all_collab_posts" ON public.collab_posts
  FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "collablocal_demo_all_collab_requests" ON public.collab_requests;
CREATE POLICY "collablocal_demo_all_collab_requests" ON public.collab_requests
  FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "collablocal_demo_all_reviews" ON public.reviews;
CREATE POLICY "collablocal_demo_all_reviews" ON public.reviews
  FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

-- ---------------------------------------------------------------------------
-- 6. Function privileges
-- ---------------------------------------------------------------------------

REVOKE ALL ON FUNCTION public.collablocal_profile_json(public.profiles) FROM PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION public.collablocal_backend_status() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.collablocal_get_profile(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.collablocal_send_otp(text, text, text, text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.collablocal_verify_otp(uuid, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.collablocal_update_profile(uuid, jsonb) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.collablocal_delete_account(text) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.collablocal_backend_status() TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.collablocal_get_profile(text) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.collablocal_send_otp(text, text, text, text, text) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.collablocal_verify_otp(uuid, text) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.collablocal_update_profile(uuid, jsonb) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.collablocal_delete_account(text) TO anon, authenticated, service_role;

-- Ask PostgREST to pick up new tables, policies and RPCs immediately.
NOTIFY pgrst, 'reload schema';
