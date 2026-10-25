-- =============================================================================
-- Migration 3/3 — Secure database functions (all SECURITY DEFINER with locked
-- search_path, explicit authorization checks, and input validation).
--
-- These are the ONLY writers for request state changes, stock adjustments,
-- and releases. Every function re-checks the caller's role and the record
-- state inside the database transaction, so client-side checks are never
-- trusted and concurrent calls cannot double-apply.
-- Run LAST (after migrations 1 and 2).
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Sequential human-readable numbers (used internally by the functions and
-- by the inventory audit trigger).
-- ---------------------------------------------------------------------------
create or replace function public.next_request_number()
returns text
language sql
volatile
as $$
  select 'REQ-' || lpad(nextval('public.item_request_number_seq')::text, 4, '0');
$$;

create or replace function public.next_transaction_number()
returns text
language sql
volatile
as $$
  select 'TXN-' || lpad(nextval('public.transaction_number_seq')::text, 4, '0');
$$;

revoke execute on function public.next_request_number() from public, anon, authenticated;
revoke execute on function public.next_transaction_number() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Helper: resolve the calling user's profile (null when signed out).
-- ---------------------------------------------------------------------------
create or replace function public.current_profile()
returns public.profiles
language sql
stable
security definer
set search_path = public
as $$
  select * from public.profiles where id = auth.uid();
$$;

-- ===========================================================================
-- TEACHER — create a multi-item request (atomic, stock revalidated)
-- p_items: JSON array of { "itemId": "<inventory uuid>", "quantity": <int> }
-- Duplicate lines for the same item are merged. Returns the new request row
-- as JSON.
-- ===========================================================================
create or replace function public.create_item_request(
  p_items jsonb,
  p_purpose text,
  p_date_needed date
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_teacher   public.profiles;
  v_request   public.item_requests;
  v_item      public.inventory_items;
  v_merged    jsonb := '{}'::jsonb;
  v_line      jsonb;
  v_key       text;
  v_qty       integer;
begin
  select * into v_teacher from public.current_profile();
  if v_teacher.id is null then
    raise exception 'You must be signed in to submit a request.';
  end if;

  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Add at least one item to the request.';
  end if;

  p_purpose := coalesce(trim(p_purpose), '');
  if p_purpose = '' then
    raise exception 'Please state the purpose of this request.';
  end if;

  if p_date_needed is null then
    raise exception 'Please choose the date you need these supplies.';
  end if;

  -- Merge duplicate lines client-side style: itemId -> summed quantity.
  for v_line in select * from jsonb_array_elements(p_items) loop
    declare
      v_item_id text := v_line ->> 'itemId';
      v_q       integer := (v_line ->> 'quantity')::integer;
    begin
      if v_item_id is null or v_q is null or v_q <= 0 then
        raise exception 'Quantities must be positive whole numbers.';
      end if;
      v_merged := jsonb_set(
        v_merged,
        array[v_item_id],
        to_jsonb(coalesce((v_merged ->> v_item_id)::integer, 0) + v_q)
      );
    end;
  end loop;

  -- Validate every line against live stock, locking the inventory rows.
  for v_key, v_qty in select key, (value)::integer from jsonb_each(v_merged)
  loop
    select * into v_item
    from public.inventory_items
    where id = (v_key)::uuid
    for update;
    if v_item.id is null then
      raise exception 'One of the requested items no longer exists.';
    end if;
    if v_qty > v_item.quantity then
      raise exception 'Only % %(s) of % currently in stock.',
        v_item.quantity, v_item.unit, v_item.name;
    end if;
  end loop;

  insert into public.item_requests (
    request_number, teacher_id, purpose, date_needed, date_requested, status
  ) values (
    public.next_request_number(), v_teacher.id, p_purpose, p_date_needed, now(), 'pending'
  )
  returning * into v_request;

  for v_key, v_qty in select key, (value)::integer from jsonb_each(v_merged)
  loop
    select * into v_item from public.inventory_items where id = (v_key)::uuid;

    insert into public.request_items (
      request_id, item_id, quantity_requested, item_name, unit, barcode
    ) values (
      v_request.id, v_item.id, v_qty, v_item.name, v_item.unit, v_item.barcode
    );

    insert into public.transactions (
      transaction_number, type, item_id, request_id, quantity, unit,
      item_name, barcode, user_id, user_name, description
    ) values (
      public.next_transaction_number(), 'REQUEST_CREATED', v_item.id, v_request.id,
      v_qty, v_item.unit, v_item.name, v_item.barcode,
      v_teacher.id, v_teacher.full_name, 'Supply request submitted.'
    );
  end loop;

  return to_jsonb(v_request);
end;
$$;

-- ===========================================================================
-- TEACHER — cancel own pending request (never touches stock)
-- ===========================================================================
create or replace function public.cancel_own_request(p_request_number text)
returns public.item_requests
language plpgsql
security definer
set search_path = public
as $$
declare
  v_teacher public.profiles;
  v_request public.item_requests;
  v_line    public.request_items;
begin
  select * into v_teacher from public.current_profile();
  if v_teacher.id is null then
    raise exception 'You must be signed in.';
  end if;

  select * into v_request
  from public.item_requests
  where request_number = trim(p_request_number)
  for update;

  if v_request.id is null then
    raise exception 'Request not found.';
  end if;
  if v_request.teacher_id <> v_teacher.id then
    raise exception 'You can only cancel your own requests.';
  end if;
  if v_request.status <> 'pending' then
    raise exception 'Only pending requests can be cancelled.';
  end if;

  update public.item_requests
  set status = 'cancelled',
      date_cancelled = now(),
      updated_at = now()
  where id = v_request.id
  returning * into v_request;

  for v_line in select * from public.request_items where request_id = v_request.id
  loop
    insert into public.transactions (
      transaction_number, type, item_id, request_id, quantity, unit,
      item_name, barcode, user_id, user_name, description
    ) values (
      public.next_transaction_number(), 'REQUEST_CANCELLED', v_line.item_id, v_request.id,
      v_line.quantity_requested, v_line.unit, v_line.item_name, v_line.barcode,
      v_teacher.id, v_teacher.full_name, 'Cancelled by the requesting teacher.'
    );
  end loop;

  return v_request;
end;
$$;

-- ===========================================================================
-- ADMIN — approve a pending request (revalidates stock, no deduction yet)
-- ===========================================================================
create or replace function public.approve_request(
  p_request_number text,
  p_remarks text default null
)
returns public.item_requests
language plpgsql
security definer
set search_path = public
as $$
declare
  v_admin   public.profiles;
  v_request public.item_requests;
  v_line    public.request_items;
  v_item    public.inventory_items;
begin
  select * into v_admin from public.current_profile();
  if v_admin.id is null or v_admin.role <> 'admin' then
    raise exception 'Only administrators can approve requests.';
  end if;

  select * into v_request
  from public.item_requests
  where request_number = trim(p_request_number)
  for update;

  if v_request.id is null then
    raise exception 'Request not found.';
  end if;
  if v_request.status <> 'pending' then
    raise exception 'Only pending requests can be approved.';
  end if;

  -- Recheck every line against live, locked stock before approving.
  for v_line in select * from public.request_items where request_id = v_request.id
  loop
    select * into v_item
    from public.inventory_items
    where id = v_line.item_id
    for update;
    if v_item.id is null then
      raise exception '% no longer exists in the inventory.', v_line.item_name;
    end if;
    if v_item.quantity < v_line.quantity_requested then
      raise exception 'Insufficient stock for %: only % %(s) left.',
        v_line.item_name, v_item.quantity, v_item.unit;
    end if;
  end loop;

  update public.item_requests
  set status = 'approved',
      approved_by = v_admin.id,
      date_approved = now(),
      admin_remarks = coalesce(nullif(trim(coalesce(p_remarks, '')), ''), admin_remarks),
      updated_at = now()
  where id = v_request.id
  returning * into v_request;

  for v_line in select * from public.request_items where request_id = v_request.id
  loop
    insert into public.transactions (
      transaction_number, type, item_id, request_id, quantity, unit,
      item_name, barcode, user_id, user_name, description
    ) values (
      public.next_transaction_number(), 'REQUEST_APPROVED', v_line.item_id, v_request.id,
      v_line.quantity_requested, v_line.unit, v_line.item_name, v_line.barcode,
      v_admin.id, v_admin.full_name,
      coalesce(nullif(trim(coalesce(p_remarks, '')), ''), 'Approved by the school administrator.')
    );
  end loop;

  return v_request;
end;
$$;

-- ===========================================================================
-- ADMIN — reject a pending/approved request (reason required, no deduction)
-- ===========================================================================
create or replace function public.reject_request(
  p_request_number text,
  p_reason text
)
returns public.item_requests
language plpgsql
security definer
set search_path = public
as $$
declare
  v_admin   public.profiles;
  v_request public.item_requests;
  v_line    public.request_items;
begin
  select * into v_admin from public.current_profile();
  if v_admin.id is null or v_admin.role <> 'admin' then
    raise exception 'Only administrators can reject requests.';
  end if;

  p_reason := coalesce(trim(coalesce(p_reason, '')), '');
  if p_reason = '' then
    raise exception 'A rejection reason is required.';
  end if;

  select * into v_request
  from public.item_requests
  where request_number = trim(p_request_number)
  for update;

  if v_request.id is null then
    raise exception 'Request not found.';
  end if;
  if v_request.status not in ('pending', 'approved') then
    raise exception 'This request can no longer be rejected.';
  end if;

  update public.item_requests
  set status = 'rejected',
      date_rejected = now(),
      admin_remarks = p_reason,
      updated_at = now()
  where id = v_request.id
  returning * into v_request;

  for v_line in select * from public.request_items where request_id = v_request.id
  loop
    insert into public.transactions (
      transaction_number, type, item_id, request_id, quantity, unit,
      item_name, barcode, user_id, user_name, description
    ) values (
      public.next_transaction_number(), 'REQUEST_REJECTED', v_line.item_id, v_request.id,
      v_line.quantity_requested, v_line.unit, v_line.item_name, v_line.barcode,
      v_admin.id, v_admin.full_name, p_reason
    );
  end loop;

  return v_request;
end;
$$;

-- ===========================================================================
-- ADMIN — save/replace the note on a request (any status)
-- ===========================================================================
create or replace function public.save_request_note(
  p_request_number text,
  p_remarks text
)
returns public.item_requests
language plpgsql
security definer
set search_path = public
as $$
declare
  v_admin   public.profiles;
  v_request public.item_requests;
  v_summary text;
begin
  select * into v_admin from public.current_profile();
  if v_admin.id is null or v_admin.role <> 'admin' then
    raise exception 'Only administrators can save notes.';
  end if;

  select * into v_request
  from public.item_requests
  where request_number = trim(p_request_number);

  if v_request.id is null then
    raise exception 'Request not found.';
  end if;

  update public.item_requests
  set admin_remarks = coalesce(trim(coalesce(p_remarks, '')), ''),
      updated_at = now()
  where id = v_request.id
  returning * into v_request;

  select string_agg(item_name, ', ') into v_summary
  from public.request_items where request_id = v_request.id;

  insert into public.transactions (
    transaction_number, type, item_id, request_id, quantity, unit,
    item_name, barcode, user_id, user_name, description
  ) values (
    public.next_transaction_number(), 'REQUEST_NOTED', null, v_request.id,
    null, null, coalesce(v_summary, ''), null,
    v_admin.id, v_admin.full_name,
    coalesce(nullif(trim(coalesce(p_remarks, '')), ''), 'Note saved.')
  );

  return v_request;
end;
$$;

-- ===========================================================================
-- ADMIN — release an approved request (atomic; the barcode-scan endpoint)
-- Locks the request row and every inventory row, revalidates status and
-- stock, deducts exactly once, stamps release details, records scanned
-- quantities, and writes one STOCK_RELEASED transaction per line. A second
-- concurrent call fails on the status check inside the same transaction.
-- ===========================================================================
create or replace function public.release_request(
  p_request_number text,
  p_remarks text default 'Released and verified via barcode scanning.'
)
returns public.item_requests
language plpgsql
security definer
set search_path = public
as $$
declare
  v_admin   public.profiles;
  v_request public.item_requests;
  v_line    public.request_items;
  v_item    public.inventory_items;
  v_updated integer;
begin
  select * into v_admin from public.current_profile();
  if v_admin.id is null or v_admin.role <> 'admin' then
    raise exception 'Only administrators can release requests.';
  end if;

  -- Lock the request row: concurrent releases serialize here, and the second
  -- one sees status = 'released' and aborts. No double deduction is possible.
  select * into v_request
  from public.item_requests
  where request_number = trim(p_request_number)
  for update;

  if v_request.id is null then
    raise exception 'Request not found.';
  end if;
  if v_request.status <> 'approved' then
    raise exception 'Only approved requests can be released.';
  end if;

  -- Validate all lines first (all-or-nothing), locking each inventory row.
  for v_line in select * from public.request_items where request_id = v_request.id
  loop
    select * into v_item
    from public.inventory_items
    where id = v_line.item_id
    for update;
    if v_item.id is null then
      raise exception '% no longer exists in the inventory.', v_line.item_name;
    end if;
    if v_item.quantity < v_line.quantity_requested then
      raise exception 'Insufficient stock for %: only % %(s) left.',
        v_line.item_name, v_item.quantity, v_item.unit;
    end if;
  end loop;

  -- Suppress the generic ITEM_UPDATED audit trigger for these movement rows;
  -- the dedicated STOCK_RELEASED records below are the real audit trail.
  perform set_config('app.skip_inventory_log', 'on', true);

  for v_line in select * from public.request_items where request_id = v_request.id
  loop
    update public.inventory_items
    set quantity = quantity - v_line.quantity_requested,
        updated_at = now()
    where id = v_line.item_id
      and quantity >= v_line.quantity_requested;
    get diagnostics v_updated = row_count;
    if v_updated = 0 then
      raise exception 'Insufficient stock for %.', v_line.item_name;
    end if;

    update public.request_items
    set quantity_scanned = quantity_requested
    where id = v_line.id;
  end loop;

  update public.item_requests
  set status = 'released',
      released_by = v_admin.id,
      date_released = now(),
      admin_remarks = coalesce(nullif(trim(coalesce(p_remarks, '')), ''), admin_remarks),
      updated_at = now()
  where id = v_request.id
  returning * into v_request;

  for v_line in select * from public.request_items where request_id = v_request.id
  loop
    insert into public.transactions (
      transaction_number, type, item_id, request_id, quantity, unit,
      item_name, barcode, user_id, user_name, description
    ) values (
      public.next_transaction_number(), 'STOCK_RELEASED', v_line.item_id, v_request.id,
      v_line.quantity_requested, v_line.unit, v_line.item_name, v_line.barcode,
      v_admin.id, v_admin.full_name,
      coalesce(nullif(trim(coalesce(p_remarks, '')), ''), 'Released to the requesting teacher.')
    );
  end loop;

  return v_request;
end;
$$;

-- ===========================================================================
-- ADMIN — quick stock adjustment with mandatory reason (STOCK_IN / STOCK_OUT)
-- Inventory can never go below zero.
-- ===========================================================================
create or replace function public.adjust_stock(
  p_item_id uuid,
  p_change integer,
  p_reason text
)
returns public.inventory_items
language plpgsql
security definer
set search_path = public
as $$
declare
  v_admin public.profiles;
  v_item  public.inventory_items;
  v_new   integer;
begin
  select * into v_admin from public.current_profile();
  if v_admin.id is null or v_admin.role <> 'admin' then
    raise exception 'Only administrators can adjust stock.';
  end if;

  if p_change is null or p_change = 0 then
    raise exception 'The adjustment amount must be a non-zero whole number.';
  end if;

  p_reason := coalesce(trim(coalesce(p_reason, '')), '');
  if p_reason = '' then
    raise exception 'A reason is required for every stock movement.';
  end if;

  select * into v_item
  from public.inventory_items
  where id = p_item_id
  for update;

  if v_item.id is null then
    raise exception 'Item not found.';
  end if;

  v_new := v_item.quantity + p_change;
  if v_new < 0 then
    raise exception 'Cannot deduct % %(s); only % %(s) in stock.',
      abs(p_change), v_item.unit, v_item.quantity, v_item.unit;
  end if;

  perform set_config('app.skip_inventory_log', 'on', true);

  update public.inventory_items
  set quantity = v_new,
      updated_at = now()
  where id = p_item_id
  returning * into v_item;

  insert into public.transactions (
    transaction_number, type, item_id, request_id, quantity, unit,
    item_name, barcode, user_id, user_name, description
  ) values (
    public.next_transaction_number(),
    (case when p_change > 0 then 'STOCK_IN' else 'STOCK_OUT' end),
    v_item.id, null, abs(p_change), v_item.unit,
    v_item.name, v_item.barcode, v_admin.id, v_admin.full_name, p_reason
  );

  return v_item;
end;
$$;

-- ===========================================================================
-- TRUSTED ADMIN PROVISIONING — promote an existing account to administrator.
-- NOT callable from the app: only the project owner (Supabase SQL Editor,
-- role `postgres`) or the service_role key may execute it. There is no public
-- administrator signup anywhere in the system.
-- Usage (SQL Editor):
--   select public.provision_admin('administrator@solanohs.edu');
-- ===========================================================================
create or replace function public.provision_admin(p_email text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if current_user not in ('postgres', 'service_role') then
    raise exception 'provision_admin can only be run by the project owner (postgres) or service_role.';
  end if;

  if coalesce(trim(coalesce(p_email, '')), '') = '' then
    raise exception 'Provide the email address of the account to promote.';
  end if;

  update public.profiles
  set role = 'admin',
      updated_at = now()
  where lower(email) = lower(trim(p_email));

  if not found then
    raise exception 'No profile found with email %. The user must sign up first.', p_email;
  end if;
end;
$$;

revoke execute on function public.provision_admin(text) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Execution rights for the app-facing RPCs: signed-in users only, never anon.
-- ---------------------------------------------------------------------------
revoke execute on function public.create_item_request(jsonb, text, date) from public, anon;
grant execute on function public.create_item_request(jsonb, text, date) to authenticated;

revoke execute on function public.cancel_own_request(text) from public, anon;
grant execute on function public.cancel_own_request(text) to authenticated;

revoke execute on function public.approve_request(text, text) from public, anon;
grant execute on function public.approve_request(text, text) to authenticated;

revoke execute on function public.reject_request(text, text) from public, anon;
grant execute on function public.reject_request(text, text) to authenticated;

revoke execute on function public.save_request_note(text, text) from public, anon;
grant execute on function public.save_request_note(text, text) to authenticated;

revoke execute on function public.release_request(text, text) from public, anon;
grant execute on function public.release_request(text, text) to authenticated;

revoke execute on function public.adjust_stock(uuid, integer, text) from public, anon;
grant execute on function public.adjust_stock(uuid, integer, text) to authenticated;
