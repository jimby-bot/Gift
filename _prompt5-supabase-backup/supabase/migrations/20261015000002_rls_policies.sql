-- =============================================================================
-- Migration 2/3 — Row Level Security, table grants, realtime publication
--
-- Deny-by-default: every table gets RLS and only the policies listed here
-- allow access. Mutations of requests, request items, and transactions happen
-- exclusively through the SECURITY DEFINER functions in migration 3.
-- Run AFTER migration 1.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Role helpers. SECURITY DEFINER so policies on other tables can call them
-- without recursing into RLS-protected profiles.
-- ---------------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

create or replace function public.is_authenticated()
returns boolean
language sql
stable
as $$
  select auth.uid() is not null;
$$;

-- ---------------------------------------------------------------------------
-- Enable RLS everywhere. We deliberately do NOT use FORCE ROW LEVEL SECURITY:
-- the SECURITY DEFINER functions in migration 3 run as the table owner
-- (postgres) and rely on the owner's RLS bypass to perform validated
-- multi-table writes. RLS still fully constrains anon/authenticated clients.
-- ---------------------------------------------------------------------------
alter table public.profiles        enable row level security;
alter table public.inventory_items enable row level security;
alter table public.item_requests   enable row level security;
alter table public.request_items   enable row level security;
alter table public.transactions    enable row level security;

-- ---------------------------------------------------------------------------
-- profiles
--   SELECT: own profile, or everything for admins.
--   UPDATE: own profile, or by admins — but only the permitted columns
--   (column grants below). role and email are never client-writable:
--   role changes go through provision_admin(), email is synced from
--   auth.users by trigger.
--   INSERT/DELETE: no policies — rows are created by the signup trigger and
--   cascade-deleted with auth.users.
-- ---------------------------------------------------------------------------
drop policy if exists "profiles_select_own_or_admin" on public.profiles;
create policy "profiles_select_own_or_admin"
  on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_admin());

drop policy if exists "profiles_update_own_or_admin" on public.profiles;
create policy "profiles_update_own_or_admin"
  on public.profiles for update to authenticated
  using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());

revoke update on public.profiles from anon, authenticated;
grant update (full_name, employee_id, department) on public.profiles to authenticated;

-- ---------------------------------------------------------------------------
-- inventory_items
--   SELECT: any signed-in user (teachers browse the catalogue).
--   INSERT/UPDATE/DELETE: admins only.
-- ---------------------------------------------------------------------------
drop policy if exists "inventory_select_authenticated" on public.inventory_items;
create policy "inventory_select_authenticated"
  on public.inventory_items for select to authenticated
  using (true);

drop policy if exists "inventory_insert_admin" on public.inventory_items;
create policy "inventory_insert_admin"
  on public.inventory_items for insert to authenticated
  with check (public.is_admin());

drop policy if exists "inventory_update_admin" on public.inventory_items;
create policy "inventory_update_admin"
  on public.inventory_items for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "inventory_delete_admin" on public.inventory_items;
create policy "inventory_delete_admin"
  on public.inventory_items for delete to authenticated
  using (public.is_admin());

-- ---------------------------------------------------------------------------
-- item_requests
--   SELECT: own requests for teachers, all requests for admins.
--   INSERT/UPDATE/DELETE: no policies — creation and every status change go
--   through the SECURITY DEFINER functions (migration 3), which revalidate
--   stock, ownership, and permissions server-side.
-- ---------------------------------------------------------------------------
drop policy if exists "requests_select_own_or_admin" on public.item_requests;
create policy "requests_select_own_or_admin"
  on public.item_requests for select to authenticated
  using (teacher_id = auth.uid() or public.is_admin());

-- ---------------------------------------------------------------------------
-- request_items — visible when the parent request is visible. No write
-- policies; lines are created/updated by the functions only.
-- ---------------------------------------------------------------------------
drop policy if exists "request_items_select_via_request" on public.request_items;
create policy "request_items_select_via_request"
  on public.request_items for select to authenticated
  using (
    exists (
      select 1 from public.item_requests r
      where r.id = request_id
        and (r.teacher_id = auth.uid() or public.is_admin())
    )
  );

-- ---------------------------------------------------------------------------
-- transactions
--   SELECT: admins see everything; teachers see only records where they are
--   the acting user (their own request submissions / cancellations).
--   No write policies — the SECURITY DEFINER functions and audit triggers
--   are the only writers.
-- ---------------------------------------------------------------------------
drop policy if exists "transactions_select_own_or_admin" on public.transactions;
create policy "transactions_select_own_or_admin"
  on public.transactions for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

-- ---------------------------------------------------------------------------
-- Lock down direct DML the RLS policies do not intentionally allow.
-- (RLS already denies without a policy; these grants make intent explicit.)
-- ---------------------------------------------------------------------------
revoke insert, update, delete on public.item_requests from anon, authenticated;
revoke insert, update, delete on public.request_items from anon, authenticated;
revoke insert, update, delete on public.transactions from anon, authenticated;

-- ---------------------------------------------------------------------------
-- Realtime: add the tables the UI live-updates on. Wrapped in DO blocks so
-- re-running never fails, and guarded for projects where the publication
-- does not exist. replica identity full lets clients receive old-row data,
-- which RLS-protected subscriptions need.
-- ---------------------------------------------------------------------------
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    begin
      alter publication supabase_realtime add table public.inventory_items;
    exception when duplicate_object then null;
    end;
    begin
      alter publication supabase_realtime add table public.item_requests;
    exception when duplicate_object then null;
    end;
    begin
      alter publication supabase_realtime add table public.transactions;
    exception when duplicate_object then null;
    end;
  end if;
end;
$$;

alter table public.inventory_items replica identity full;
alter table public.item_requests   replica identity full;
alter table public.transactions    replica identity full;
