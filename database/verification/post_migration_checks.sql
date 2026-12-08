-- Post-migration diagnostic checks. Run AFTER migrations 0001–0007 and Auth bootstrap.
-- Read-only checks; this script does not change application data.

-- 1. Role profile counts: expected exactly one admin and one family_member.
select role, count(*) as total
from public.user_profiles
group by role
order by role;

-- 2. RLS status on application tables.
select c.relname as table_name, c.relrowsecurity as rls_enabled
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relkind = 'r'
  and c.relname in (
    'user_profiles','family_generations','family_members','family_relationships',
    'payment_periods','payments','cash_accounts','cash_transactions',
    'family_events','family_documents','family_document_members',
    'family_drive_settings','activity_logs','member_photo_codes','member_photo_sessions'
  )
order by c.relname;

-- 3. Current RLS policies.
select tablename, policyname, cmd, roles, qual, with_check
from pg_policies
where schemaname = 'public'
order by tablename, policyname;

-- 4. Storage bucket must remain private.
select id, name, public, file_size_limit, allowed_mime_types
from storage.buckets
where id = 'family-documents';

-- 5. Critical RPC functions and execute grants.
select
  p.proname as function_name,
  has_function_privilege('authenticated', p.oid, 'EXECUTE') as authenticated_can_execute,
  has_function_privilege('anon', p.oid, 'EXECUTE') as anon_can_execute
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.proname in (
    'current_app_role',
    'is_app_admin',
    'can_upload_member_photo',
    'admin_issue_member_photo_code',
    'redeem_member_photo_code',
    'confirm_my_member_photo',
    'admin_record_family_payment',
    'admin_void_cash_transaction',
    'admin_create_cash_transaction',
    'prevent_opening_balance_change_after_activity'
  )
order by p.proname;

-- 6. Integrity triggers.
select event_object_table as table_name, trigger_name, action_timing, event_manipulation
from information_schema.triggers
where trigger_schema = 'public'
order by event_object_table, trigger_name;

-- 7. Calculated cash balances (empty result is expected before cash accounts exist).
select * from public.cash_account_balances order by account_name;
