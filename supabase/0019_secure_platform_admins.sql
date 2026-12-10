-- 0019_secure_platform_admins.sql
-- Secure the platform_admins table by revoking public access, enabling RLS, and adding audit logging.

-- 1. Revoke all privileges for the anon role on the platform_admins table
revoke all on public.platform_admins from anon;

-- 2. Enable Row Level Security (RLS) if not already enabled
alter table public.platform_admins enable row level security;

-- 3. Policy: only service_role can SELECT
create policy platform_admins_select on public.platform_admins
  for select using (auth.role() = 'service_role');

-- 4. Policy: only service_role can INSERT / UPDATE / DELETE
create policy platform_admins_modify on public.platform_admins
  for all using (auth.role() = 'service_role');

-- 5. (Optional) Move the table to a private schema to ensure it is never exposed via the public API
-- Uncomment the following lines if you want to move the table.
-- create schema if not exists private;
-- alter table public.platform_admins set schema private;

-- 6. Create an audit table for unauthorized access attempts
create table if not exists public.security_audit (
  id uuid primary key default gen_random_uuid(),
  event text not null,
  details jsonb,
  created_at timestamptz default now()
);

-- 7. Function to log anonymous access attempts
create or replace function public.log_unauth_access() returns trigger
language plpgsql security definer as $$
begin
  insert into public.security_audit(event, details)
  values (
    'unauth_platform_admins_access',
    jsonb_build_object('role', current_user, 'action', TG_OP, 'row', row_to_json(NEW))
  );
  return NEW;
end;
$$;

-- 8. Note: PostgreSQL does not support BEFORE SELECT triggers.
-- To monitor unauthorized SELECT attempts, rely on RLS policies and audit logs via Supabase's built‑in logging.
