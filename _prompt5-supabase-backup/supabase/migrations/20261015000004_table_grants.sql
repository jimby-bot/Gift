-- =============================================================================
-- Migration 4 — Table access grants (FIX)
-- Supabase no longer gives the app's roles access to new tables automatically.
-- Without these, every read returns "permission denied for table ...".
-- Run AFTER migrations 1-3. Safe to re-run. RLS policies still decide which rows
-- each user can see/change; these grants only open the door.
-- =============================================================================

grant usage on schema public to anon, authenticated, service_role;

-- profiles: read own/admin (RLS); update limited to safe columns (already in migration 2)
grant select on public.profiles to authenticated;
grant update (full_name, employee_id, department) on public.profiles to authenticated;

-- inventory: everyone signed in reads, admins write (RLS enforces admin)
grant select, insert, update, delete on public.inventory_items to authenticated;

-- requests / lines / audit log: read only; writes go through secure functions
grant select on public.item_requests to authenticated;
grant select on public.request_items to authenticated;
grant select on public.transactions  to authenticated;

-- server/admin tooling
grant all on public.profiles, public.inventory_items, public.item_requests,
             public.request_items, public.transactions to service_role;
grant usage, select on sequence public.item_request_number_seq,
                                public.transaction_number_seq to service_role;

-- helper functions used by policies and the app
grant execute on function public.is_admin()          to authenticated;
grant execute on function public.is_authenticated()  to authenticated;
grant execute on function public.current_profile()   to authenticated;