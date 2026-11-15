-- Migration: 0022_fix_orders_can_write_rls.sql
-- Allow approved shops with free, basic, or pro plans to write orders without trial expiration blocks

CREATE OR REPLACE FUNCTION public.shop_can_write(p_shop uuid, p_product text) 
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM shops s 
    LEFT JOIN entitlements e ON e.shop_id = s.id AND e.product = p_product
    WHERE s.id = p_shop 
      AND s.status = 'approved' 
      AND s.deleted_at IS NULL
      AND (
        -- For expenses and orders: approved shop on free, basic, or pro plan can write
        (p_product IN ('expenses', 'orders') AND (
          s.plan IN ('free', 'basic', 'pro')
          OR e.plan IN ('free', 'basic', 'pro')
          OR e.plan_tier IN ('free', 'basic', 'pro')
          OR coalesce(e.trial_ends_at, '-infinity') > now()
          OR coalesce(e.paid_until, '-infinity') > now()
        ))
        -- For billing or legacy products:
        OR (p_product NOT IN ('expenses', 'orders') AND (
          coalesce(e.trial_ends_at, '-infinity') > now() 
          OR coalesce(e.paid_until, '-infinity') > now()
        ))
      )
  )
$$;
