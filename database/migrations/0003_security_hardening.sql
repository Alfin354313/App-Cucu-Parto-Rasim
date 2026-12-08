-- 0003_security_hardening.sql
-- Apply AFTER 0001_initial_schema.sql and 0002_supabase_storage.sql.
-- This migration replaces permissive/draft policies with role-aware RLS.
-- It does not create Auth users. Create exactly two users in Supabase Auth first,
-- then run the bootstrap block in docs/SUPABASE-SETUP.md.

begin;

create extension if not exists pgcrypto;

-- The shared account is family-wide read-only. Role changes are never exposed
-- through client-side INSERT/UPDATE/DELETE policies.
create unique index if not exists user_profiles_one_admin
  on public.user_profiles ((role)) where role = 'admin';
create unique index if not exists user_profiles_one_family_account
  on public.user_profiles ((role)) where role = 'family_member';

create or replace function public.current_app_role()
returns text
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select p.role
  from public.user_profiles p
  where p.id = (select auth.uid())
  limit 1
$$;

create or replace function public.is_app_admin()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select coalesce(public.current_app_role() = 'admin', false)
$$;

revoke all on function public.current_app_role() from public, anon;
revoke all on function public.is_app_admin() from public, anon;
grant execute on function public.current_app_role() to authenticated;
grant execute on function public.is_app_admin() to authenticated;

-- Financial history is retained. Corrections are recorded as voids, not hard deletes.
alter table public.payments
  add column if not exists voided_at timestamptz,
  add column if not exists voided_by uuid references auth.users(id) on delete set null,
  add column if not exists void_reason text;
alter table public.cash_transactions
  add column if not exists voided_at timestamptz,
  add column if not exists voided_by uuid references auth.users(id) on delete set null,
  add column if not exists void_reason text;
alter table public.family_members
  add column if not exists photo_storage_path text;

-- Per-person, single-use photo verification. Codes are issued by Admin and
-- communicated outside the shared login. Plain codes are never stored.
create table if not exists public.member_photo_codes (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.family_members(id) on delete cascade,
  code_hash text not null,
  expires_at timestamptz not null,
  used_at timestamptz,
  issued_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now()
);

create table if not exists public.member_photo_sessions (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.family_members(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  expires_at timestamptz not null,
  consumed_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists member_photo_codes_member_idx
  on public.member_photo_codes(member_id, expires_at desc);
create index if not exists member_photo_sessions_user_idx
  on public.member_photo_sessions(user_id, member_id, expires_at desc);

alter table public.member_photo_codes enable row level security;
alter table public.member_photo_sessions enable row level security;
revoke all on public.member_photo_codes from anon, authenticated;
revoke all on public.member_photo_sessions from anon, authenticated;

-- Admin issues a one-time code; the returned value should be handed to the
-- identified family member privately, never placed in application logs.
create or replace function public.admin_issue_member_photo_code(p_member_id uuid)
returns text
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_code text;
begin
  if auth.uid() is null or not public.is_app_admin() then
    raise exception 'Akses ditolak' using errcode = '42501';
  end if;
  if not exists (
    select 1 from public.family_members
    where id = p_member_id and deleted_at is null and is_active = true
  ) then
    raise exception 'Anggota tidak ditemukan atau tidak aktif';
  end if;

  update public.member_photo_codes
     set used_at = coalesce(used_at, now())
   where member_id = p_member_id and used_at is null;

  v_code := encode(gen_random_bytes(6), 'hex');
  insert into public.member_photo_codes(member_id, code_hash, expires_at, issued_by)
  values (p_member_id, crypt(v_code, gen_salt('bf')), now() + interval '30 minutes', auth.uid());

  insert into public.activity_logs(actor_id, action, entity_type, entity_id, details)
  values (auth.uid(), 'issue_photo_verification', 'family_member', p_member_id::text,
          jsonb_build_object('expires_in_minutes', 30));

  return v_code;
end;
$$;

revoke all on function public.admin_issue_member_photo_code(uuid) from public, anon;
grant execute on function public.admin_issue_member_photo_code(uuid) to authenticated;

-- Redeem code while signed into the one shared family account. The short-lived
-- session is bound to that Auth user AND one member; it cannot authorize another
-- member's storage path.
create or replace function public.redeem_member_photo_code(p_member_id uuid, p_code text)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_code_id uuid;
begin
  if auth.uid() is null or public.current_app_role() <> 'family_member' then
    raise exception 'Akun Anggota Keluarga diperlukan' using errcode = '42501';
  end if;
  if length(coalesce(p_code, '')) < 8 or length(p_code) > 64 then
    return false;
  end if;

  select id into v_code_id
  from public.member_photo_codes
  where member_id = p_member_id
    and used_at is null
    and expires_at > now()
    and code_hash = crypt(p_code, code_hash)
  order by created_at desc
  limit 1
  for update;

  if v_code_id is null then
    return false;
  end if;

  update public.member_photo_codes set used_at = now() where id = v_code_id;
  insert into public.member_photo_sessions(member_id, user_id, expires_at)
  values (p_member_id, auth.uid(), now() + interval '20 minutes');

  insert into public.activity_logs(actor_id, action, entity_type, entity_id, details)
  values (auth.uid(), 'redeem_photo_verification', 'family_member', p_member_id::text, '{}'::jsonb);

  return true;
end;
$$;

revoke all on function public.redeem_member_photo_code(uuid, text) from public, anon;
grant execute on function public.redeem_member_photo_code(uuid, text) to authenticated;

-- Called after the object is uploaded. Enforces the exact member path and
-- consumes the session while updating only that member's photo metadata.
create or replace function public.confirm_my_member_photo(p_member_id uuid, p_object_path text)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $body$
declare
  v_session_id uuid;
begin
  if auth.uid() is null or public.current_app_role() <> 'family_member' then
    raise exception 'Akun Anggota Keluarga diperlukan' using errcode = '42501';
  end if;

  if p_object_path is null
     or split_part(p_object_path, '/', 1) <> 'member-photos'
     or split_part(p_object_path, '/', 2) <> p_member_id::text
     or split_part(p_object_path, '/', 3) = ''
     or array_length(string_to_array(p_object_path, '/'), 1) <> 3
     or split_part(p_object_path, '/', 3) !~ '^[A-Za-z0-9._-]+' then
    raise exception 'Lokasi foto tidak valid';
  end if;

  if not exists (
    select 1
    from storage.objects o
    where o.bucket_id = 'family-documents'
      and o.name = p_object_path
      and coalesce(o.metadata->>'mimetype', '') in ('image/jpeg', 'image/png', 'image/webp')
      and coalesce(nullif(o.metadata->>'size', '')::bigint, 0) <= 5242880
  ) then
    raise exception 'File foto tidak ditemukan atau format/ukurannya tidak valid';
  end if;

  select id into v_session_id
  from public.member_photo_sessions
  where member_id = p_member_id
    and user_id = auth.uid()
    and consumed_at is null
    and expires_at > now()
  order by created_at desc
  limit 1
  for update;

  if v_session_id is null then
    raise exception 'Verifikasi foto tidak ditemukan atau sudah kedaluwarsa' using errcode = '42501';
  end if;

  update public.family_members
     set photo_storage_path = p_object_path,
         updated_at = now()
   where id = p_member_id and is_active = true and deleted_at is null;

  if not found then
    raise exception 'Anggota tidak aktif atau tidak ditemukan';
  end if;

  update public.member_photo_sessions
     set consumed_at = now()
   where id = v_session_id;

  insert into public.activity_logs(actor_id, action, entity_type, entity_id, details)
  values (auth.uid(), 'update_verified_member_photo', 'family_member', p_member_id::text,
          jsonb_build_object('storage_path', p_object_path));
end;
$body$;

revoke all on function public.confirm_my_member_photo(uuid, text) from public, anon;
grant execute on function public.confirm_my_member_photo(uuid, text) to authenticated;

-- Storage RLS evaluates subqueries as the caller. Use a narrowly scoped
-- SECURITY DEFINER predicate because member_photo_sessions intentionally has
-- no direct SELECT policy.
create or replace function public.can_upload_member_photo(p_member_id_text text)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $body$
  select case
    when auth.uid() is not null
      and length(coalesce(p_member_id_text, '')) = 36
      and p_member_id_text ~* '^[0-9a-f-]{36}'
    then exists (
      select 1
      from public.member_photo_sessions s
      where s.user_id = auth.uid()
        and s.member_id = p_member_id_text::uuid
        and s.consumed_at is null
        and s.expires_at > now()
    )
    else false
  end
$body$;

revoke all on function public.can_upload_member_photo(text) from public, anon;
grant execute on function public.can_upload_member_photo(text) to authenticated;

-- Remove every draft policy from the two initial migrations before installing
-- the final least-privilege policy set.
do $$
declare r record;
begin
  for r in
    select schemaname, tablename, policyname
    from pg_policies
    where schemaname = 'public'
      and tablename in (
        'user_profiles','family_generations','family_members','family_relationships',
        'payment_periods','payments','cash_accounts','cash_transactions',
        'family_events','family_documents','family_document_members',
        'family_drive_settings','activity_logs'
      )
  loop
    execute format('drop policy if exists %I on %I.%I', r.policyname, r.schemaname, r.tablename);
  end loop;
end $$;

-- Every authenticated family user can read family records. The shared account
-- gets no write policies; Admin receives full table access through RLS.
create policy profiles_read_self_or_admin on public.user_profiles
for select to authenticated
using (id = auth.uid() or public.is_app_admin());

create policy generations_family_read on public.family_generations
for select to authenticated using (true);
create policy generations_admin_write on public.family_generations
for all to authenticated using (public.is_app_admin()) with check (public.is_app_admin());

create policy members_family_read on public.family_members
for select to authenticated using (deleted_at is null or public.is_app_admin());
create policy members_admin_write on public.family_members
for all to authenticated using (public.is_app_admin()) with check (public.is_app_admin());

create policy relationships_family_read on public.family_relationships
for select to authenticated using (true);
create policy relationships_admin_write on public.family_relationships
for all to authenticated using (public.is_app_admin()) with check (public.is_app_admin());

create policy periods_family_read on public.payment_periods
for select to authenticated using (true);
create policy periods_admin_write on public.payment_periods
for all to authenticated using (public.is_app_admin()) with check (public.is_app_admin());

create policy payments_family_read on public.payments
for select to authenticated using (true);
create policy payments_admin_write on public.payments
for all to authenticated using (public.is_app_admin()) with check (public.is_app_admin());

create policy accounts_family_read on public.cash_accounts
for select to authenticated using (true);
create policy accounts_admin_write on public.cash_accounts
for all to authenticated using (public.is_app_admin()) with check (public.is_app_admin());

create policy transactions_family_read on public.cash_transactions
for select to authenticated using (true);
create policy transactions_admin_write on public.cash_transactions
for all to authenticated using (public.is_app_admin()) with check (public.is_app_admin());

create policy events_family_read on public.family_events
for select to authenticated using (true);
create policy events_admin_write on public.family_events
for all to authenticated using (public.is_app_admin()) with check (public.is_app_admin());

create policy documents_family_read on public.family_documents
for select to authenticated using (true);
create policy documents_admin_write on public.family_documents
for all to authenticated using (public.is_app_admin()) with check (public.is_app_admin());

create policy document_members_family_read on public.family_document_members
for select to authenticated using (true);
create policy document_members_admin_write on public.family_document_members
for all to authenticated using (public.is_app_admin()) with check (public.is_app_admin());

create policy drive_settings_admin_only on public.family_drive_settings
for all to authenticated using (public.is_app_admin()) with check (public.is_app_admin());

create policy activity_logs_admin_read on public.activity_logs
for select to authenticated using (public.is_app_admin());

-- Private storage: family may read; Admin may manage all objects. Member photo
-- upload is permitted only for the verified member UUID path.
drop policy if exists "family users can read family documents" on storage.objects;
drop policy if exists "admins can upload family documents" on storage.objects;
drop policy if exists "admins can update family documents" on storage.objects;
drop policy if exists "admins can delete family documents" on storage.objects;
drop policy if exists family_bucket_read on storage.objects;
drop policy if exists admin_bucket_insert on storage.objects;
drop policy if exists admin_bucket_update on storage.objects;
drop policy if exists admin_bucket_delete on storage.objects;
drop policy if exists verified_member_photo_insert on storage.objects;

create policy family_bucket_read on storage.objects
for select to authenticated
using (bucket_id = 'family-documents');

create policy admin_bucket_insert on storage.objects
for insert to authenticated
with check (bucket_id = 'family-documents' and public.is_app_admin());

create policy verified_member_photo_insert on storage.objects
for insert to authenticated
with check (
  bucket_id = 'family-documents'
  and (storage.foldername(name))[1] = 'member-photos'
  and public.can_upload_member_photo((storage.foldername(name))[2])
  and coalesce(metadata->>'mimetype', '') in ('image/jpeg', 'image/png', 'image/webp')
  and coalesce((metadata->>'size')::bigint, 0) <= 5242880
);

create policy admin_bucket_update on storage.objects
for update to authenticated
using (bucket_id = 'family-documents' and public.is_app_admin())
with check (bucket_id = 'family-documents' and public.is_app_admin());

create policy admin_bucket_delete on storage.objects
for delete to authenticated
using (bucket_id = 'family-documents' and public.is_app_admin());

commit;

    and exists (
      select 1
      from public.member_photo_sessions s
      where s.user_id = auth.uid()
        and s.member_id = p_member_id_text::uuid
        and s.consumed_at is null
        and s.expires_at > now()
    )
$;

revoke all on function public.can_upload_member_photo(text) from public, anon;
grant execute on function public.can_upload_member_photo(text) to authenticated;

-- Remove every draft policy from the two initial migrations before installing
-- the final least-privilege policy set.
do $$
declare r record;
begin
  for r in
    select schemaname, tablename, policyname
    from pg_policies
    where schemaname = 'public'
      and tablename in (
        'user_profiles','family_generations','family_members','family_relationships',
        'payment_periods','payments','cash_accounts','cash_transactions',
        'family_events','family_documents','family_document_members',
        'family_drive_settings','activity_logs'
      )
  loop
    execute format('drop policy if exists %I on %I.%I', r.policyname, r.schemaname, r.tablename);
  end loop;
end $$;

-- Every authenticated family user can read family records. The shared account
-- gets no write policies; Admin receives full table access through RLS.
create policy profiles_read_self_or_admin on public.user_profiles
for select to authenticated
using (id = auth.uid() or public.is_app_admin());

create policy generations_family_read on public.family_generations
for select to authenticated using (true);
create policy generations_admin_write on public.family_generations
for all to authenticated using (public.is_app_admin()) with check (public.is_app_admin());

create policy members_family_read on public.family_members
for select to authenticated using (deleted_at is null or public.is_app_admin());
create policy members_admin_write on public.family_members
for all to authenticated using (public.is_app_admin()) with check (public.is_app_admin());

create policy relationships_family_read on public.family_relationships
for select to authenticated using (true);
create policy relationships_admin_write on public.family_relationships
for all to authenticated using (public.is_app_admin()) with check (public.is_app_admin());

create policy periods_family_read on public.payment_periods
for select to authenticated using (true);
create policy periods_admin_write on public.payment_periods
for all to authenticated using (public.is_app_admin()) with check (public.is_app_admin());

create policy payments_family_read on public.payments
for select to authenticated using (true);
create policy payments_admin_write on public.payments
for all to authenticated using (public.is_app_admin()) with check (public.is_app_admin());

create policy accounts_family_read on public.cash_accounts
for select to authenticated using (true);
create policy accounts_admin_write on public.cash_accounts
for all to authenticated using (public.is_app_admin()) with check (public.is_app_admin());

create policy transactions_family_read on public.cash_transactions
for select to authenticated using (true);
create policy transactions_admin_write on public.cash_transactions
for all to authenticated using (public.is_app_admin()) with check (public.is_app_admin());

create policy events_family_read on public.family_events
for select to authenticated using (true);
create policy events_admin_write on public.family_events
for all to authenticated using (public.is_app_admin()) with check (public.is_app_admin());

create policy documents_family_read on public.family_documents
for select to authenticated using (true);
create policy documents_admin_write on public.family_documents
for all to authenticated using (public.is_app_admin()) with check (public.is_app_admin());

create policy document_members_family_read on public.family_document_members
for select to authenticated using (true);
create policy document_members_admin_write on public.family_document_members
for all to authenticated using (public.is_app_admin()) with check (public.is_app_admin());

create policy drive_settings_admin_only on public.family_drive_settings
for all to authenticated using (public.is_app_admin()) with check (public.is_app_admin());

create policy activity_logs_admin_read on public.activity_logs
for select to authenticated using (public.is_app_admin());

-- Private storage: family may read; Admin may manage all objects. Member photo
-- upload is permitted only for the verified member UUID path.
drop policy if exists "family users can read family documents" on storage.objects;
drop policy if exists "admins can upload family documents" on storage.objects;
drop policy if exists "admins can update family documents" on storage.objects;
drop policy if exists "admins can delete family documents" on storage.objects;
drop policy if exists family_bucket_read on storage.objects;
drop policy if exists admin_bucket_insert on storage.objects;
drop policy if exists admin_bucket_update on storage.objects;
drop policy if exists admin_bucket_delete on storage.objects;
drop policy if exists verified_member_photo_insert on storage.objects;

create policy family_bucket_read on storage.objects
for select to authenticated
using (bucket_id = 'family-documents');

create policy admin_bucket_insert on storage.objects
for insert to authenticated
with check (bucket_id = 'family-documents' and public.is_app_admin());

create policy verified_member_photo_insert on storage.objects
for insert to authenticated
with check (
  bucket_id = 'family-documents'
  and (storage.foldername(name))[1] = 'member-photos'
  and public.can_upload_member_photo((storage.foldername(name))[2])
  and coalesce(metadata->>'mimetype', '') in ('image/jpeg', 'image/png', 'image/webp')
  and coalesce((metadata->>'size')::bigint, 0) <= 5242880
);

create policy admin_bucket_update on storage.objects
for update to authenticated
using (bucket_id = 'family-documents' and public.is_app_admin())
with check (bucket_id = 'family-documents' and public.is_app_admin());

create policy admin_bucket_delete on storage.objects
for delete to authenticated
using (bucket_id = 'family-documents' and public.is_app_admin());

commit;
) then
    raise exception 'Lokasi foto tidak valid';
  end if;
  if not exists (
    select 1 from storage.objects o
    where o.bucket_id = 'family-documents'
      and o.name = p_object_path
      and coalesce(o.metadata->>'mimetype', '') in ('image/jpeg', 'image/png', 'image/webp')
      and coalesce((o.metadata->>'size')::bigint, 0) <= 5242880
  ) then
    raise exception 'File foto tidak ditemukan atau format/ukurannya tidak valid';
  end if;

  select id into v_session_id
  from public.member_photo_sessions
  where member_id = p_member_id
    and user_id = auth.uid()
    and consumed_at is null
    and expires_at > now()
  order by created_at desc
  limit 1
  for update;

  if v_session_id is null then
    raise exception 'Verifikasi foto tidak ditemukan atau sudah kedaluwarsa' using errcode = '42501';
  end if;

  update public.family_members
     set photo_storage_path = p_object_path,
         updated_at = now()
   where id = p_member_id and is_active = true and deleted_at is null;

  if not found then
    raise exception 'Anggota tidak aktif atau tidak ditemukan';
  end if;

  update public.member_photo_sessions
     set consumed_at = now()
   where id = v_session_id;

  insert into public.activity_logs(actor_id, action, entity_type, entity_id, details)
  values (auth.uid(), 'update_verified_member_photo', 'family_member', p_member_id::text,
          jsonb_build_object('storage_path', p_object_path));
end;
$$;

revoke all on function public.confirm_my_member_photo(uuid, text) from public, anon;
grant execute on function public.confirm_my_member_photo(uuid, text) to authenticated;

-- Storage RLS evaluates subqueries as the caller. Use a narrowly scoped
-- SECURITY DEFINER predicate because member_photo_sessions intentionally has
-- no direct SELECT policy.
create or replace function public.can_upload_member_photo(p_member_id_text text)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $
  select
    auth.uid() is not null
    and p_member_id_text ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}
-- Remove every draft policy from the two initial migrations before installing
-- the final least-privilege policy set.
do $$
declare r record;
begin
  for r in
    select schemaname, tablename, policyname
    from pg_policies
    where schemaname = 'public'
      and tablename in (
        'user_profiles','family_generations','family_members','family_relationships',
        'payment_periods','payments','cash_accounts','cash_transactions',
        'family_events','family_documents','family_document_members',
        'family_drive_settings','activity_logs'
      )
  loop
    execute format('drop policy if exists %I on %I.%I', r.policyname, r.schemaname, r.tablename);
  end loop;
end $$;

-- Every authenticated family user can read family records. The shared account
-- gets no write policies; Admin receives full table access through RLS.
create policy profiles_read_self_or_admin on public.user_profiles
for select to authenticated
using (id = auth.uid() or public.is_app_admin());

create policy generations_family_read on public.family_generations
for select to authenticated using (true);
create policy generations_admin_write on public.family_generations
for all to authenticated using (public.is_app_admin()) with check (public.is_app_admin());

create policy members_family_read on public.family_members
for select to authenticated using (deleted_at is null or public.is_app_admin());
create policy members_admin_write on public.family_members
for all to authenticated using (public.is_app_admin()) with check (public.is_app_admin());

create policy relationships_family_read on public.family_relationships
for select to authenticated using (true);
create policy relationships_admin_write on public.family_relationships
for all to authenticated using (public.is_app_admin()) with check (public.is_app_admin());

create policy periods_family_read on public.payment_periods
for select to authenticated using (true);
create policy periods_admin_write on public.payment_periods
for all to authenticated using (public.is_app_admin()) with check (public.is_app_admin());

create policy payments_family_read on public.payments
for select to authenticated using (true);
create policy payments_admin_write on public.payments
for all to authenticated using (public.is_app_admin()) with check (public.is_app_admin());

create policy accounts_family_read on public.cash_accounts
for select to authenticated using (true);
create policy accounts_admin_write on public.cash_accounts
for all to authenticated using (public.is_app_admin()) with check (public.is_app_admin());

create policy transactions_family_read on public.cash_transactions
for select to authenticated using (true);
create policy transactions_admin_write on public.cash_transactions
for all to authenticated using (public.is_app_admin()) with check (public.is_app_admin());

create policy events_family_read on public.family_events
for select to authenticated using (true);
create policy events_admin_write on public.family_events
for all to authenticated using (public.is_app_admin()) with check (public.is_app_admin());

create policy documents_family_read on public.family_documents
for select to authenticated using (true);
create policy documents_admin_write on public.family_documents
for all to authenticated using (public.is_app_admin()) with check (public.is_app_admin());

create policy document_members_family_read on public.family_document_members
for select to authenticated using (true);
create policy document_members_admin_write on public.family_document_members
for all to authenticated using (public.is_app_admin()) with check (public.is_app_admin());

create policy drive_settings_admin_only on public.family_drive_settings
for all to authenticated using (public.is_app_admin()) with check (public.is_app_admin());

create policy activity_logs_admin_read on public.activity_logs
for select to authenticated using (public.is_app_admin());

-- Private storage: family may read; Admin may manage all objects. Member photo
-- upload is permitted only for the verified member UUID path.
drop policy if exists "family users can read family documents" on storage.objects;
drop policy if exists "admins can upload family documents" on storage.objects;
drop policy if exists "admins can update family documents" on storage.objects;
drop policy if exists "admins can delete family documents" on storage.objects;
drop policy if exists family_bucket_read on storage.objects;
drop policy if exists admin_bucket_insert on storage.objects;
drop policy if exists admin_bucket_update on storage.objects;
drop policy if exists admin_bucket_delete on storage.objects;
drop policy if exists verified_member_photo_insert on storage.objects;

create policy family_bucket_read on storage.objects
for select to authenticated
using (bucket_id = 'family-documents');

create policy admin_bucket_insert on storage.objects
for insert to authenticated
with check (bucket_id = 'family-documents' and public.is_app_admin());

create policy verified_member_photo_insert on storage.objects
for insert to authenticated
with check (
  bucket_id = 'family-documents'
  and (storage.foldername(name))[1] = 'member-photos'
  and public.can_upload_member_photo((storage.foldername(name))[2])
  and coalesce(metadata->>'mimetype', '') in ('image/jpeg', 'image/png', 'image/webp')
  and coalesce((metadata->>'size')::bigint, 0) <= 5242880
);

create policy admin_bucket_update on storage.objects
for update to authenticated
using (bucket_id = 'family-documents' and public.is_app_admin())
with check (bucket_id = 'family-documents' and public.is_app_admin());

create policy admin_bucket_delete on storage.objects
for delete to authenticated
using (bucket_id = 'family-documents' and public.is_app_admin());

commit;

    and exists (
      select 1
      from public.member_photo_sessions s
      where s.user_id = auth.uid()
        and s.member_id = p_member_id_text::uuid
        and s.consumed_at is null
        and s.expires_at > now()
    )
$;

revoke all on function public.can_upload_member_photo(text) from public, anon;
grant execute on function public.can_upload_member_photo(text) to authenticated;

-- Remove every draft policy from the two initial migrations before installing
-- the final least-privilege policy set.
do $$
declare r record;
begin
  for r in
    select schemaname, tablename, policyname
    from pg_policies
    where schemaname = 'public'
      and tablename in (
        'user_profiles','family_generations','family_members','family_relationships',
        'payment_periods','payments','cash_accounts','cash_transactions',
        'family_events','family_documents','family_document_members',
        'family_drive_settings','activity_logs'
      )
  loop
    execute format('drop policy if exists %I on %I.%I', r.policyname, r.schemaname, r.tablename);
  end loop;
end $$;

-- Every authenticated family user can read family records. The shared account
-- gets no write policies; Admin receives full table access through RLS.
create policy profiles_read_self_or_admin on public.user_profiles
for select to authenticated
using (id = auth.uid() or public.is_app_admin());

create policy generations_family_read on public.family_generations
for select to authenticated using (true);
create policy generations_admin_write on public.family_generations
for all to authenticated using (public.is_app_admin()) with check (public.is_app_admin());

create policy members_family_read on public.family_members
for select to authenticated using (deleted_at is null or public.is_app_admin());
create policy members_admin_write on public.family_members
for all to authenticated using (public.is_app_admin()) with check (public.is_app_admin());

create policy relationships_family_read on public.family_relationships
for select to authenticated using (true);
create policy relationships_admin_write on public.family_relationships
for all to authenticated using (public.is_app_admin()) with check (public.is_app_admin());

create policy periods_family_read on public.payment_periods
for select to authenticated using (true);
create policy periods_admin_write on public.payment_periods
for all to authenticated using (public.is_app_admin()) with check (public.is_app_admin());

create policy payments_family_read on public.payments
for select to authenticated using (true);
create policy payments_admin_write on public.payments
for all to authenticated using (public.is_app_admin()) with check (public.is_app_admin());

create policy accounts_family_read on public.cash_accounts
for select to authenticated using (true);
create policy accounts_admin_write on public.cash_accounts
for all to authenticated using (public.is_app_admin()) with check (public.is_app_admin());

create policy transactions_family_read on public.cash_transactions
for select to authenticated using (true);
create policy transactions_admin_write on public.cash_transactions
for all to authenticated using (public.is_app_admin()) with check (public.is_app_admin());

create policy events_family_read on public.family_events
for select to authenticated using (true);
create policy events_admin_write on public.family_events
for all to authenticated using (public.is_app_admin()) with check (public.is_app_admin());

create policy documents_family_read on public.family_documents
for select to authenticated using (true);
create policy documents_admin_write on public.family_documents
for all to authenticated using (public.is_app_admin()) with check (public.is_app_admin());

create policy document_members_family_read on public.family_document_members
for select to authenticated using (true);
create policy document_members_admin_write on public.family_document_members
for all to authenticated using (public.is_app_admin()) with check (public.is_app_admin());

create policy drive_settings_admin_only on public.family_drive_settings
for all to authenticated using (public.is_app_admin()) with check (public.is_app_admin());

create policy activity_logs_admin_read on public.activity_logs
for select to authenticated using (public.is_app_admin());

-- Private storage: family may read; Admin may manage all objects. Member photo
-- upload is permitted only for the verified member UUID path.
drop policy if exists "family users can read family documents" on storage.objects;
drop policy if exists "admins can upload family documents" on storage.objects;
drop policy if exists "admins can update family documents" on storage.objects;
drop policy if exists "admins can delete family documents" on storage.objects;
drop policy if exists family_bucket_read on storage.objects;
drop policy if exists admin_bucket_insert on storage.objects;
drop policy if exists admin_bucket_update on storage.objects;
drop policy if exists admin_bucket_delete on storage.objects;
drop policy if exists verified_member_photo_insert on storage.objects;

create policy family_bucket_read on storage.objects
for select to authenticated
using (bucket_id = 'family-documents');

create policy admin_bucket_insert on storage.objects
for insert to authenticated
with check (bucket_id = 'family-documents' and public.is_app_admin());

create policy verified_member_photo_insert on storage.objects
for insert to authenticated
with check (
  bucket_id = 'family-documents'
  and (storage.foldername(name))[1] = 'member-photos'
  and exists (
    select 1 from public.member_photo_sessions s
    where s.user_id = auth.uid()
      and s.member_id::text = (storage.foldername(name))[2]
      and s.consumed_at is null
      and s.expires_at > now()
  )
);

create policy admin_bucket_update on storage.objects
for update to authenticated
using (bucket_id = 'family-documents' and public.is_app_admin())
with check (bucket_id = 'family-documents' and public.is_app_admin());

create policy admin_bucket_delete on storage.objects
for delete to authenticated
using (bucket_id = 'family-documents' and public.is_app_admin());

commit;
