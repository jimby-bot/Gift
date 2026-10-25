-- =============================================================================
-- Migration 1/3 — Schema: tables, constraints, indexes, sequences, triggers
-- Project: Solano IMS (Web-Based Inventory Management System)
--
-- Safe to run on an existing Supabase project: every CREATE uses IF NOT
-- EXISTS / OR REPLACE and no data is dropped or overwritten. Run this file
-- FIRST (Supabase Dashboard → SQL Editor → paste → Run, or `supabase db push`).
-- =============================================================================

create extension if not exists pgcrypto;

-- Human-readable sequential numbers (REQ-0001, TXN-0001). Sequences skip
-- numbers on rollback; uniqueness is enforced on the columns themselves.
create sequence if not exists public.item_request_number_seq start 1;
create sequence if not exists public.transaction_number_seq start 1;

-- ---------------------------------------------------------------------------
-- profiles — one row per auth.users, created automatically by trigger below.
-- Public signup always gets role 'teacher'; promotion to 'admin' happens only
-- through provision_admin() run by the project owner (migration 3).
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  full_name   text        not null default '',
  employee_id text        not null default '',
  department  text        not null default '',
  email       text        not null,
  role        text        not null default 'teacher'
              check (role in ('teacher', 'admin')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create unique index if not exists profiles_email_lower_key
  on public.profiles (lower(email));
create index if not exists profiles_role_idx on public.profiles (role);

-- ---------------------------------------------------------------------------
-- inventory_items
-- ---------------------------------------------------------------------------
create table if not exists public.inventory_items (
  id            uuid primary key default gen_random_uuid(),
  name          text        not null check (length(trim(name)) > 0),
  category      text        not null default 'General',
  barcode       text        not null unique,
  quantity      integer     not null default 0 check (quantity >= 0),
  unit          text        not null default 'piece',
  minimum_stock integer     not null default 0 check (minimum_stock >= 0),
  description   text        not null default '',
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create index if not exists inventory_items_category_idx
  on public.inventory_items (category);
create index if not exists inventory_items_name_lower_idx
  on public.inventory_items (lower(name));

-- ---------------------------------------------------------------------------
-- item_requests — header of a teacher supply request.
-- date_rejected / date_cancelled extend the required model so the request
-- timeline (used by both dashboards) keeps working.
-- ---------------------------------------------------------------------------
create table if not exists public.item_requests (
  id              uuid primary key default gen_random_uuid(),
  request_number  text        not null unique,
  teacher_id      uuid        not null references public.profiles (id),
  purpose         text        not null check (length(trim(purpose)) > 0),
  date_needed     date        not null,
  date_requested  timestamptz not null default now(),
  status          text        not null default 'pending'
                  check (status in ('pending', 'approved', 'rejected', 'released', 'cancelled')),
  admin_remarks   text        not null default '',
  approved_by     uuid        references public.profiles (id),
  date_approved   timestamptz,
  date_rejected   timestamptz,
  released_by     uuid        references public.profiles (id),
  date_released   timestamptz,
  date_cancelled  timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create index if not exists item_requests_teacher_idx
  on public.item_requests (teacher_id);
create index if not exists item_requests_status_idx
  on public.item_requests (status);
create index if not exists item_requests_date_requested_idx
  on public.item_requests (date_requested desc);

-- ---------------------------------------------------------------------------
-- request_items — lines of a request. item_name / unit / barcode are snapshot
-- copies so history stays readable even if the item is later deleted.
-- ---------------------------------------------------------------------------
create table if not exists public.request_items (
  id                 uuid primary key default gen_random_uuid(),
  request_id         uuid        not null references public.item_requests (id) on delete cascade,
  item_id            uuid        not null references public.inventory_items (id),
  quantity_requested integer     not null check (quantity_requested > 0),
  quantity_scanned   integer     not null default 0 check (quantity_scanned >= 0),
  item_name          text        not null default '',
  unit               text        not null default 'piece',
  barcode            text        not null default '',
  created_at         timestamptz not null default now(),
  unique (request_id, item_id)
);

create index if not exists request_items_request_idx
  on public.request_items (request_id);
create index if not exists request_items_item_idx
  on public.request_items (item_id);

-- ---------------------------------------------------------------------------
-- transactions — audit log. item_name / barcode / unit / user_name are
-- snapshots; item_id / request_id keep relational links where they still exist.
-- ---------------------------------------------------------------------------
create table if not exists public.transactions (
  id                 uuid        primary key default gen_random_uuid(),
  transaction_number text        not null unique,
  type               text        not null check (type in (
                       'REQUEST_CREATED', 'REQUEST_APPROVED', 'REQUEST_REJECTED',
                       'REQUEST_CANCELLED', 'STOCK_RELEASED', 'STOCK_IN', 'STOCK_OUT',
                       'REQUEST_NOTED', 'ITEM_CREATED', 'ITEM_UPDATED', 'ITEM_DELETED')),
  item_id            uuid        references public.inventory_items (id) on delete set null,
  request_id         uuid        references public.item_requests (id) on delete set null,
  quantity           integer,
  unit               text,
  item_name          text        not null default '',
  barcode            text,
  user_id            uuid        references public.profiles (id) on delete set null,
  user_name          text        not null default 'System',
  description        text        not null default '',
  created_at         timestamptz not null default now()
);

create index if not exists transactions_created_at_idx
  on public.transactions (created_at desc);
create index if not exists transactions_item_idx on public.transactions (item_id);
create index if not exists transactions_user_idx on public.transactions (user_id);
create index if not exists transactions_request_idx on public.transactions (request_id);
create index if not exists transactions_type_idx on public.transactions (type);

-- ---------------------------------------------------------------------------
-- updated_at maintenance triggers
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists inventory_items_set_updated_at on public.inventory_items;
create trigger inventory_items_set_updated_at
  before update on public.inventory_items
  for each row execute function public.set_updated_at();

drop trigger if exists item_requests_set_updated_at on public.item_requests;
create trigger item_requests_set_updated_at
  before update on public.item_requests
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Auto-create a teacher profile whenever a user signs up (Supabase Auth).
-- Role is ALWAYS 'teacher' here — admins are provisioned separately.
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, employee_id, department, role)
  values (
    new.id,
    new.email,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), 'New Teacher'),
    coalesce(new.raw_user_meta_data ->> 'employee_id', ''),
    coalesce(new.raw_user_meta_data ->> 'department', ''),
    'teacher'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Keep profiles.email in sync when the auth user changes their email
-- (e.g. after confirming an email address update).
-- ---------------------------------------------------------------------------
create or replace function public.handle_user_email_sync()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.email is distinct from old.email then
    update public.profiles set email = new.email where id = new.id;
  end if;
  return new;
end;
$$;

drop trigger if exists on_auth_user_email_sync on auth.users;
create trigger on_auth_user_email_sync
  after update of email on auth.users
  for each row execute function public.handle_user_email_sync();

-- ---------------------------------------------------------------------------
-- Audit trail for admin inventory CRUD: ITEM_CREATED / ITEM_UPDATED /
-- ITEM_DELETED transactions are written automatically so no client code can
-- skip them. Stock movements performed by adjust_stock / release_request set
-- app.skip_inventory_log so they are not double-logged as item edits.
-- ---------------------------------------------------------------------------
create or replace function public.log_inventory_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor_id   uuid := auth.uid();
  v_actor_name text;
  v_remark     text;
begin
  select full_name into v_actor_name from public.profiles where id = v_actor_id;
  v_actor_name := coalesce(v_actor_name, 'System');

  if coalesce(current_setting('app.skip_inventory_log', true), '') <> '' then
    return null;
  end if;

  if tg_op = 'INSERT' then
    insert into public.transactions (
      transaction_number, type, item_id, request_id, quantity, unit,
      item_name, barcode, user_id, user_name, description
    ) values (
      public.next_transaction_number(), 'ITEM_CREATED', new.id, null,
      new.quantity, new.unit, new.name, new.barcode, v_actor_id, v_actor_name,
      'Item created with ' || new.quantity || ' ' || new.unit || '(s) opening stock.'
    );
    return new;
  elsif tg_op = 'UPDATE' then
    if new.quantity is distinct from old.quantity then
      v_remark := 'Details edited; stock '
        || (case when new.quantity > old.quantity then 'increased' else 'decreased' end)
        || ' from ' || old.quantity || ' to ' || new.quantity || ' ' || new.unit || '(s).';
    else
      v_remark := 'Details edited.';
    end if;
    insert into public.transactions (
      transaction_number, type, item_id, request_id, quantity, unit,
      item_name, barcode, user_id, user_name, description
    ) values (
      public.next_transaction_number(), 'ITEM_UPDATED', new.id, null,
      new.quantity, new.unit, new.name, new.barcode, v_actor_id, v_actor_name, v_remark
    );
    return new;
  elsif tg_op = 'DELETE' then
    insert into public.transactions (
      transaction_number, type, item_id, request_id, quantity, unit,
      item_name, barcode, user_id, user_name, description
    ) values (
      public.next_transaction_number(), 'ITEM_DELETED', old.id, null,
      old.quantity, old.unit, old.name, old.barcode, v_actor_id, v_actor_name,
      'Item deleted with ' || old.quantity || ' ' || old.unit || '(s) in stock.'
    );
    return old;
  end if;

  return null;
end;
$$;

drop trigger if exists inventory_items_audit on public.inventory_items;
create trigger inventory_items_audit
  after insert or update on public.inventory_items
  for each row execute function public.log_inventory_change();

drop trigger if exists inventory_items_audit_delete on public.inventory_items;
create trigger inventory_items_audit_delete
  before delete on public.inventory_items
  for each row execute function public.log_inventory_change();
