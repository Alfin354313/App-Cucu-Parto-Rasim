-- 0004_integrity_audit_and_balances.sql
-- Apply after 0003_security_hardening.sql.

begin;

-- A parent edge is directed from parent (from_member_id) to child (to_member_id).
-- Reject an edge if it would make any descendant become an ancestor.
create or replace function public.prevent_family_tree_cycle()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
declare
  v_cycle boolean;
begin
  if new.relationship_type <> 'parent' then
    return new;
  end if;

  with recursive descendants(member_id, visited) as (
    select new.to_member_id, array[new.to_member_id]::uuid[]
    union all
    select r.to_member_id, d.visited || r.to_member_id
    from public.family_relationships r
    join descendants d on r.from_member_id = d.member_id
    where r.relationship_type = 'parent'
      and r.id is distinct from new.id
      and not (r.to_member_id = any(d.visited))
  )
  select exists(
    select 1 from descendants where member_id = new.from_member_id
  ) into v_cycle;

  if v_cycle then
    raise exception 'Relasi orang tua-anak membentuk siklus dan tidak dapat disimpan';
  end if;
  return new;
end;
$$;

drop trigger if exists family_relationships_cycle_guard on public.family_relationships;
create trigger family_relationships_cycle_guard
before insert or update of from_member_id, to_member_id, relationship_type
on public.family_relationships
for each row execute function public.prevent_family_tree_cycle();

-- A spouse relationship is represented by one unordered pair. Multiple
-- different spouses remain allowed, including multiple marriages over time.
create unique index if not exists family_relationships_spouse_pair_unique
on public.family_relationships (
  least(from_member_id, to_member_id),
  greatest(from_member_id, to_member_id)
)
where relationship_type = 'spouse';

-- Financial records must be voided with a reason, never physically deleted.
create or replace function public.prevent_financial_hard_delete()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  raise exception 'Transaksi keuangan tidak boleh dihapus permanen. Gunakan status void/batal dan isi alasan.';
end;
$$;

drop trigger if exists payments_no_hard_delete on public.payments;
create trigger payments_no_hard_delete
before delete on public.payments
for each row execute function public.prevent_financial_hard_delete();

drop trigger if exists cash_transactions_no_hard_delete on public.cash_transactions;
create trigger cash_transactions_no_hard_delete
before delete on public.cash_transactions
for each row execute function public.prevent_financial_hard_delete();

create or replace function public.validate_financial_void_reason()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if new.voided_at is not null and nullif(trim(new.void_reason), '') is null then
    raise exception 'Alasan pembatalan wajib diisi';
  end if;
  if old.voided_at is not null and new.voided_at is null then
    raise exception 'Transaksi yang sudah dibatalkan tidak dapat diaktifkan kembali';
  end if;
  return new;
end;
$$;

drop trigger if exists payments_void_reason_guard on public.payments;
create trigger payments_void_reason_guard
before update on public.payments
for each row execute function public.validate_financial_void_reason();

drop trigger if exists cash_transactions_void_reason_guard on public.cash_transactions;
create trigger cash_transactions_void_reason_guard
before update on public.cash_transactions
for each row execute function public.validate_financial_void_reason();

-- Append-only audit trail: records operation metadata and changed field names,
-- not full row contents or private values.
create or replace function public.write_activity_audit()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_old jsonb := case when tg_op in ('UPDATE','DELETE') then to_jsonb(old) else '{}'::jsonb end;
  v_new jsonb := case when tg_op in ('INSERT','UPDATE') then to_jsonb(new) else '{}'::jsonb end;
  v_id text;
  v_fields jsonb;
begin
  v_id := coalesce(v_new->>'id', v_old->>'id',
                   concat_ws(':', v_new->>'document_id', v_new->>'member_id'),
                   concat_ws(':', v_old->>'document_id', v_old->>'member_id'));
  if tg_op = 'UPDATE' then
    select coalesce(jsonb_agg(k), '[]'::jsonb) into v_fields
    from (
      select key as k
      from jsonb_object_keys(v_new) as keys(key)
      where v_new->key is distinct from v_old->key
    ) changed;
  elsif tg_op = 'INSERT' then
    v_fields := '["created"]'::jsonb;
  else
    v_fields := '["deleted"]'::jsonb;
  end if;

  insert into public.activity_logs(actor_id, action, entity_type, entity_id, details)
  values (
    auth.uid(),
    lower(tg_op),
    tg_table_name,
    v_id,
    jsonb_build_object('changed_fields', v_fields)
  );

  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;

drop trigger if exists audit_family_members on public.family_members;
create trigger audit_family_members after insert or update or delete on public.family_members
for each row execute function public.write_activity_audit();

drop trigger if exists audit_family_relationships on public.family_relationships;
create trigger audit_family_relationships after insert or update or delete on public.family_relationships
for each row execute function public.write_activity_audit();

drop trigger if exists audit_payments on public.payments;
create trigger audit_payments after insert or update or delete on public.payments
for each row execute function public.write_activity_audit();

drop trigger if exists audit_cash_transactions on public.cash_transactions;
create trigger audit_cash_transactions after insert or update or delete on public.cash_transactions
for each row execute function public.write_activity_audit();

drop trigger if exists audit_family_documents on public.family_documents;
create trigger audit_family_documents after insert or update or delete on public.family_documents
for each row execute function public.write_activity_audit();

-- Calculated balances; transfers reduce the source and increase destination.
-- Voided transactions are excluded. The view runs with caller privileges.
create or replace view public.cash_account_balances
with (security_invoker = true)
as
select
  a.id as account_id,
  a.account_name,
  a.account_type,
  a.opening_balance,
  a.opening_balance
    + coalesce(sum(
        case
          when t.id is null then 0
          when t.transaction_type = 'income' and t.account_id = a.id then t.amount
          when t.transaction_type = 'expense' and t.account_id = a.id then -t.amount
          when t.transaction_type = 'transfer' and t.account_id = a.id then -t.amount
          when t.transaction_type = 'transfer' and t.destination_account_id = a.id then t.amount
          else 0
        end
      ), 0) as current_balance
from public.cash_accounts a
left join public.cash_transactions t
  on (t.account_id = a.id or t.destination_account_id = a.id)
 and t.voided_at is null
group by a.id, a.account_name, a.account_type, a.opening_balance;

grant select on public.cash_account_balances to authenticated;

commit;
