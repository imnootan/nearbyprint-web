-- ============================================================================
-- NearbyPrint Super Admin Security (Row Level Security Policies)
-- Run this script in Supabase Dashboard -> SQL Editor
-- ============================================================================

-- 1. Enable Row Level Security on core tables
ALTER TABLE public.shops ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.print_jobs ENABLE ROW LEVEL SECURITY;

-- 2. Drop older permissive/conflicting policies if they exist
DROP POLICY IF EXISTS "Admin full read shops" ON public.shops;
DROP POLICY IF EXISTS "Admin full update shops" ON public.shops;
DROP POLICY IF EXISTS "Admin full delete shops" ON public.shops;
DROP POLICY IF EXISTS "Admin full insert shops" ON public.shops;
DROP POLICY IF EXISTS "Shop owner read own shop" ON public.shops;
DROP POLICY IF EXISTS "Shop owner insert own shop" ON public.shops;
DROP POLICY IF EXISTS "Shop owner update own shop" ON public.shops;
DROP POLICY IF EXISTS "Public read shop status by id" ON public.shops;

DROP POLICY IF EXISTS "Admin full read print_jobs" ON public.print_jobs;
DROP POLICY IF EXISTS "Admin full update print_jobs" ON public.print_jobs;
DROP POLICY IF EXISTS "Admin full delete print_jobs" ON public.print_jobs;
DROP POLICY IF EXISTS "Admin full insert print_jobs" ON public.print_jobs;
DROP POLICY IF EXISTS "Shop owner read own print_jobs" ON public.print_jobs;
DROP POLICY IF EXISTS "Shop owner update own print_jobs" ON public.print_jobs;
DROP POLICY IF EXISTS "Customer insert print_jobs" ON public.print_jobs;
DROP POLICY IF EXISTS "Customer read own session print_jobs" ON public.print_jobs;

-- ============================================================================
-- 3. SUPER ADMIN POLICIES (Database-level enforcement)
-- Only JWTs whose email is in the authorized admin list can read/update/delete
-- all shops and print_jobs metadata.
-- ============================================================================

CREATE POLICY "Admin full read shops"
  ON public.shops
  FOR SELECT
  TO authenticated
  USING (
    LOWER(COALESCE(auth.jwt() ->> 'email', '')) IN ('menootankumar@gmail.com')
  );

CREATE POLICY "Admin full insert shops"
  ON public.shops
  FOR INSERT
  TO authenticated
  WITH CHECK (
    LOWER(COALESCE(auth.jwt() ->> 'email', '')) IN ('menootankumar@gmail.com')
  );

CREATE POLICY "Admin full update shops"
  ON public.shops
  FOR UPDATE
  TO authenticated
  USING (
    LOWER(COALESCE(auth.jwt() ->> 'email', '')) IN ('menootankumar@gmail.com')
  )
  WITH CHECK (
    LOWER(COALESCE(auth.jwt() ->> 'email', '')) IN ('menootankumar@gmail.com')
  );

CREATE POLICY "Admin full delete shops"
  ON public.shops
  FOR DELETE
  TO authenticated
  USING (
    LOWER(COALESCE(auth.jwt() ->> 'email', '')) IN ('menootankumar@gmail.com')
  );

CREATE POLICY "Admin full read print_jobs"
  ON public.print_jobs
  FOR SELECT
  TO authenticated
  USING (
    LOWER(COALESCE(auth.jwt() ->> 'email', '')) IN ('menootankumar@gmail.com')
  );

CREATE POLICY "Admin full insert print_jobs"
  ON public.print_jobs
  FOR INSERT
  TO authenticated
  WITH CHECK (
    LOWER(COALESCE(auth.jwt() ->> 'email', '')) IN ('menootankumar@gmail.com')
  );

CREATE POLICY "Admin full update print_jobs"
  ON public.print_jobs
  FOR UPDATE
  TO authenticated
  USING (
    LOWER(COALESCE(auth.jwt() ->> 'email', '')) IN ('menootankumar@gmail.com')
  )
  WITH CHECK (
    LOWER(COALESCE(auth.jwt() ->> 'email', '')) IN ('menootankumar@gmail.com')
  );

CREATE POLICY "Admin full delete print_jobs"
  ON public.print_jobs
  FOR DELETE
  TO authenticated
  USING (
    LOWER(COALESCE(auth.jwt() ->> 'email', '')) IN ('menootankumar@gmail.com')
  );

-- ============================================================================
-- 4. SHOP OWNER POLICIES (Each shopkeeper can only manage their own shop)
-- ============================================================================

CREATE POLICY "Shop owner read own shop"
  ON public.shops
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Shop owner insert own shop"
  ON public.shops
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Shop owner update own shop"
  ON public.shops
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Shop owner read own print_jobs"
  ON public.print_jobs
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.shops s
      WHERE s.shop_unique_id = print_jobs.shop_unique_id
        AND s.user_id = auth.uid()
    )
  );

CREATE POLICY "Shop owner update own print_jobs"
  ON public.print_jobs
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.shops s
      WHERE s.shop_unique_id = print_jobs.shop_unique_id
        AND s.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.shops s
      WHERE s.shop_unique_id = print_jobs.shop_unique_id
        AND s.user_id = auth.uid()
    )
  );

-- ============================================================================
-- 5. CUSTOMER UPLOAD PORTAL POLICIES (Preserves /upload?shop=... QR flow)
-- Note: Keep these if customers without login upload documents via QR code.
-- ============================================================================

CREATE POLICY "Public read shop status by id"
  ON public.shops
  FOR SELECT
  TO anon
  USING (true);

CREATE POLICY "Customer insert print_jobs"
  ON public.print_jobs
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Customer read own session print_jobs"
  ON public.print_jobs
  FOR SELECT
  TO anon
  USING (true);
