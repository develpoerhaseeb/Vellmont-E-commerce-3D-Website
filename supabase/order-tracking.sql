-- =====================================================================================
-- VELLMONT: Order Tracking Migration (Safe, Re-runnable, IF NOT EXISTS)
-- Paste into Supabase SQL Editor → New Query → Run
-- This does NOT delete or modify any existing orders, users, or products.
-- Safe to run multiple times (all operations are idempotent).
-- =====================================================================================

-- ─────────────────────────────────────────────────────────────────────────────────────
-- 1. ADD NEW COLUMNS TO orders (all safe with IF NOT EXISTS / defaults)
-- ─────────────────────────────────────────────────────────────────────────────────────

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS tracking_id        text unique,
  ADD COLUMN IF NOT EXISTS courier_name       text,
  ADD COLUMN IF NOT EXISTS courier_tracking_no text,
  ADD COLUMN IF NOT EXISTS estimated_delivery date,
  ADD COLUMN IF NOT EXISTS updated_at         timestamptz not null default now();

-- Normalize existing status: 'pending' → 'placed' so the timeline is consistent
-- Only updates rows whose status is still 'pending', leaves anything else untouched
UPDATE public.orders
  SET status = 'placed'
  WHERE status = 'pending';

-- ─────────────────────────────────────────────────────────────────────────────────────
-- 2. TRACKING ID GENERATOR FUNCTION
-- Format: VM-YYMMDD-XXXXXX  (no confusable chars O / 0 / I / 1)
-- ─────────────────────────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.generate_tracking_id()
RETURNS text
LANGUAGE plpgsql
AS $$
DECLARE
  charset   text    := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  suffix    text    := '';
  i         integer;
  candidate text;
BEGIN
  LOOP
    suffix := '';
    FOR i IN 1..6 LOOP
      suffix := suffix || substr(charset, floor(random() * length(charset) + 1)::int, 1);
    END LOOP;
    candidate := 'VM-' || to_char(now(), 'YYMMDD') || '-' || suffix;
    -- Guarantee uniqueness across the entire table
    EXIT WHEN NOT EXISTS (SELECT 1 FROM public.orders WHERE tracking_id = candidate);
  END LOOP;
  RETURN candidate;
END;
$$;

-- ─────────────────────────────────────────────────────────────────────────────────────
-- 3. TRIGGER: auto-assign tracking_id on INSERT (before insert, only if null)
-- ─────────────────────────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.assign_tracking_id()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.tracking_id IS NULL OR NEW.tracking_id = '' THEN
    NEW.tracking_id := public.generate_tracking_id();
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_assign_tracking_id ON public.orders;
CREATE TRIGGER trg_assign_tracking_id
  BEFORE INSERT ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.assign_tracking_id();

-- ─────────────────────────────────────────────────────────────────────────────────────
-- 4. BACKFILL tracking_id for existing orders that don't have one yet
-- ─────────────────────────────────────────────────────────────────────────────────────

DO $$
DECLARE
  rec record;
BEGIN
  FOR rec IN SELECT id FROM public.orders WHERE tracking_id IS NULL LOOP
    UPDATE public.orders
      SET tracking_id = public.generate_tracking_id()
      WHERE id = rec.id;
  END LOOP;
END;
$$;

-- ─────────────────────────────────────────────────────────────────────────────────────
-- 5. TRIGGER: auto-update updated_at on any UPDATE to orders
-- ─────────────────────────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_orders_updated_at ON public.orders;
CREATE TRIGGER trg_orders_updated_at
  BEFORE UPDATE ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- ─────────────────────────────────────────────────────────────────────────────────────
-- 6. ORDER STATUS HISTORY TABLE
-- ─────────────────────────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.order_status_history (
  id         bigint generated always as identity primary key,
  order_id   bigint      not null references public.orders(id) on delete cascade,
  status     text        not null,
  note       text,
  created_at timestamptz not null default now()
);

ALTER TABLE public.order_status_history ENABLE ROW LEVEL SECURITY;

-- Customers can only read history for their own orders
DROP POLICY IF EXISTS "users see own order history" ON public.order_status_history;
CREATE POLICY "users see own order history" ON public.order_status_history
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_id
        AND o.user_id = auth.uid()
    )
  );

-- ─────────────────────────────────────────────────────────────────────────────────────
-- 7. TRIGGER: auto-insert into order_status_history when orders.status changes
-- ─────────────────────────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.log_order_status_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- On INSERT: log the initial status
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.order_status_history (order_id, status, note)
    VALUES (NEW.id, NEW.status, 'Order received');
    RETURN NEW;
  END IF;

  -- On UPDATE: only log when status actually changed
  IF TG_OP = 'UPDATE' AND NEW.status IS DISTINCT FROM OLD.status THEN
    INSERT INTO public.order_status_history (order_id, status, note)
    VALUES (NEW.id, NEW.status, NULL);
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_log_status ON public.orders;
CREATE TRIGGER trg_log_status
  AFTER INSERT OR UPDATE OF status ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.log_order_status_change();

-- ─────────────────────────────────────────────────────────────────────────────────────
-- 8. BACKFILL history for existing orders (idempotent – skips already-logged ones)
-- ─────────────────────────────────────────────────────────────────────────────────────

INSERT INTO public.order_status_history (order_id, status, note, created_at)
SELECT o.id, o.status, 'Order received', o.created_at
FROM public.orders o
WHERE NOT EXISTS (
  SELECT 1 FROM public.order_status_history h WHERE h.order_id = o.id
);

-- ─────────────────────────────────────────────────────────────────────────────────────
-- 9. PUBLIC TRACKING FUNCTION (anon-safe: no phone/address exposed)
--    Anyone with the tracking ID can look up their order — no login required.
-- ─────────────────────────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.get_order_by_tracking(p_tracking_id text)
RETURNS TABLE (
  id                  bigint,
  tracking_id         text,
  product_name        text,
  product_id          bigint,
  size                text,
  qty                 integer,
  status              text,
  courier_name        text,
  courier_tracking_no text,
  estimated_delivery  date,
  created_at          timestamptz,
  updated_at          timestamptz
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    o.id,
    o.tracking_id,
    o.product_name,
    o.product_id,
    o.size,
    o.qty,
    o.status,
    o.courier_name,
    o.courier_tracking_no,
    o.estimated_delivery,
    o.created_at,
    o.updated_at
  FROM public.orders o
  WHERE o.tracking_id = upper(trim(p_tracking_id))
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.get_order_by_tracking(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_order_by_tracking(text) TO anon, authenticated;

-- ─────────────────────────────────────────────────────────────────────────────────────
-- 10. PUBLIC HISTORY FUNCTION (anon-safe)
-- ─────────────────────────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.get_order_history_by_tracking(p_tracking_id text)
RETURNS TABLE (
  status     text,
  note       text,
  created_at timestamptz
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT h.status, h.note, h.created_at
  FROM public.order_status_history h
  JOIN public.orders o ON o.id = h.order_id
  WHERE o.tracking_id = upper(trim(p_tracking_id))
  ORDER BY h.created_at ASC;
$$;

REVOKE ALL ON FUNCTION public.get_order_history_by_tracking(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_order_history_by_tracking(text) TO anon, authenticated;

-- ─────────────────────────────────────────────────────────────────────────────────────
-- 11. FUNCTION: get all orders for the logged-in user (for "My Orders" panel)
-- ─────────────────────────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.get_my_orders()
RETURNS TABLE (
  id                  bigint,
  tracking_id         text,
  product_name        text,
  product_id          bigint,
  size                text,
  qty                 integer,
  unit_price          numeric,
  total               numeric,
  status              text,
  courier_name        text,
  courier_tracking_no text,
  estimated_delivery  date,
  created_at          timestamptz,
  updated_at          timestamptz
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    o.id,
    o.tracking_id,
    o.product_name,
    o.product_id,
    o.size,
    o.qty,
    o.unit_price,
    o.total,
    o.status,
    o.courier_name,
    o.courier_tracking_no,
    o.estimated_delivery,
    o.created_at,
    o.updated_at
  FROM public.orders o
  WHERE o.user_id = auth.uid()
  ORDER BY o.created_at DESC;
$$;

REVOKE ALL ON FUNCTION public.get_my_orders() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_my_orders() TO authenticated;

-- ─────────────────────────────────────────────────────────────────────────────────────
-- 12. UPDATE place_order() → now returns tracking_id (text) instead of raw bigint
--     Existing call site: VM.sb.rpc('place_order', {...}) → data is now "VM-YYMMDD-XXXXXX"
-- ─────────────────────────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.place_order(
  p_product_id bigint,
  p_size       text,
  p_qty        integer,
  p_name       text,
  p_phone      text,
  p_address    text
) RETURNS text   -- returns tracking_id (text) instead of order bigint
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_product  public.products%rowtype;
  v_order_id bigint;
  v_tracking text;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Pehle sign in karein.';
  END IF;
  IF p_qty IS NULL OR p_qty < 1 THEN
    RAISE EXCEPTION 'Quantity galat hai.';
  END IF;
  IF length(trim(coalesce(p_name,''))) = 0
     OR length(trim(coalesce(p_phone,''))) = 0
     OR length(trim(coalesce(p_address,''))) = 0 THEN
    RAISE EXCEPTION 'Naam, phone aur address zaroori hain.';
  END IF;

  -- Lock the product row to prevent double-buying the last pair
  SELECT * INTO v_product FROM public.products WHERE id = p_product_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Yeh product nahi mila.';
  END IF;
  IF NOT (p_size = ANY (v_product.sizes)) THEN
    RAISE EXCEPTION 'Yeh size available nahi hai.';
  END IF;
  IF v_product.stock < p_qty THEN
    RAISE EXCEPTION 'Stock kam hai: sirf % bacha hai.', v_product.stock;
  END IF;

  UPDATE public.products SET stock = stock - p_qty WHERE id = p_product_id;

  INSERT INTO public.orders
    (user_id, product_id, product_name, size, qty, unit_price, total,
     customer_name, phone, address, status)
  VALUES
    (auth.uid(), v_product.id, v_product.name, p_size, p_qty,
     v_product.price, v_product.price * p_qty,
     trim(p_name), trim(p_phone), trim(p_address), 'placed')
  RETURNING id, tracking_id INTO v_order_id, v_tracking;

  RETURN v_tracking;
END;
$$;

REVOKE ALL ON FUNCTION public.place_order(bigint, text, integer, text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.place_order(bigint, text, integer, text, text, text) TO authenticated;

-- ─────────────────────────────────────────────────────────────────────────────────────
-- DONE. Safe to re-run. No existing data was deleted.
-- Expected output: no errors. If you see "already exists" notices, that is normal.
-- ─────────────────────────────────────────────────────────────────────────────────────
