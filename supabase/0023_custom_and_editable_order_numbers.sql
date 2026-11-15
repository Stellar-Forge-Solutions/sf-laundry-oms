-- Migration: 0023_custom_and_editable_order_numbers.sql
-- Allow setting next starting order number in settings and editable order numbers on order form

-- 1. Add next_order_no column to order_settings
ALTER TABLE public.order_settings
  ADD COLUMN IF NOT EXISTS next_order_no integer CHECK (next_order_no > 0);

-- 2. Grant insert and update on order_no to authenticated users
GRANT INSERT (order_no) ON public.orders TO authenticated;
GRANT UPDATE (order_no) ON public.orders TO authenticated;

-- 3. Update orders_before() trigger function
CREATE OR REPLACE FUNCTION public.orders_before() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  v_reset boolean := false;
  v_max integer := 1000;
  v_next_no integer := null;
  v_last_no integer := 0;
BEGIN
  IF tg_op = 'INSERT' THEN
    PERFORM pg_advisory_xact_lock(hashtext('order_no:' || new.shop_id::text));

    -- Fetch cyclic reset settings and next_order_no for this shop
    SELECT coalesce(reset_order_no, false), coalesce(max_order_no, 1000), next_order_no
      INTO v_reset, v_max, v_next_no
      FROM public.order_settings
     WHERE shop_id = new.shop_id;

    IF new.order_no IS NOT NULL AND new.order_no > 0 THEN
      -- User explicitly entered/specified an order number on the form (e.g., 213 or 1001)
      IF v_next_no IS NOT NULL AND new.order_no >= v_next_no THEN
        UPDATE public.order_settings SET next_order_no = null WHERE shop_id = new.shop_id;
      END IF;
    ELSIF v_next_no IS NOT NULL AND v_next_no > 0 THEN
      -- Use next_order_no configured in shop settings
      new.order_no := v_next_no;
      UPDATE public.order_settings SET next_order_no = null WHERE shop_id = new.shop_id;
    ELSE
      -- Standard auto-increment from latest order
      SELECT order_no
        INTO v_last_no
        FROM public.orders
       WHERE shop_id = new.shop_id
       ORDER BY created_at DESC, id DESC
       LIMIT 1;

      IF v_reset IS TRUE AND coalesce(v_last_no, 0) >= v_max THEN
        new.order_no := 1;
      ELSE
        new.order_no := coalesce(v_last_no, 0) + 1;
      END IF;
    END IF;

    new.delivered_at := CASE WHEN new.stage_key = 'delivered' THEN now() END;
    new.paid_at := CASE WHEN new.payment_status IN ('paid', 'partial') AND coalesce(new.amount_paid, 0) > 0 THEN now() ELSE null end;
  ELSE -- UPDATE
    IF new.order_no IS NOT NULL AND new.order_no > 0 THEN
      new.order_no := new.order_no;
    ELSE
      new.order_no := old.order_no;
    END IF;
    new.token := old.token;
    new.shop_id := old.shop_id;
    new.delivered_at := CASE WHEN new.stage_key = 'delivered' THEN coalesce(old.delivered_at, now()) ELSE null END;

    IF new.payment_status IN ('paid', 'partial') AND coalesce(new.amount_paid, 0) > 0 THEN
      IF old.paid_at IS NULL OR old.payment_status IS DISTINCT FROM new.payment_status OR old.amount_paid IS DISTINCT FROM new.amount_paid THEN
        new.paid_at := now();
      ELSE
        new.paid_at := old.paid_at;
      END IF;
    ELSE
      new.paid_at := null;
    END IF;
  END IF;
  RETURN new;
END $$;
