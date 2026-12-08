-- 0010_payment_proof_uploads.sql
-- Extends atomic payment posting with a private receipt attachment.

begin;

drop function if exists public.admin_record_family_payment(uuid, uuid, numeric, uuid, date, text, text);

create function public.admin_record_family_payment(
  p_member_id uuid,
  p_period_id uuid,
  p_amount numeric,
  p_account_id uuid,
  p_payment_date date default current_date,
  p_payment_method text default null,
  p_description text default null,
  p_proof_storage_path text default null
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $body$
declare
  v_payment_id uuid;
  v_due numeric(14,2);
  v_total numeric(14,2);
begin
  if auth.uid() is null or not public.is_app_admin() then
    raise exception 'Akses ditolak' using errcode = '42501';
  end if;
  if p_amount is null or p_amount <= 0 then
    raise exception 'Nominal pembayaran harus lebih dari nol';
  end if;
  if not exists (
    select 1 from public.family_members
    where id = p_member_id and is_active and deleted_at is null
  ) then
    raise exception 'Anggota tidak aktif atau tidak ditemukan';
  end if;
  if not exists (
    select 1 from public.cash_accounts where id = p_account_id and is_active
  ) then
    raise exception 'Akun kas/bank tidak aktif atau tidak ditemukan';
  end if;

  if p_proof_storage_path is not null and (
    p_proof_storage_path not like 'payment-proofs/%'
    or not exists (
      select 1
      from storage.objects o
      where o.bucket_id = 'family-documents'
        and o.name = p_proof_storage_path
        and coalesce(o.metadata->>'mimetype', '') in ('image/jpeg', 'image/png', 'image/webp', 'application/pdf')
        and coalesce(nullif(o.metadata->>'size', '')::bigint, 0) <= 10485760
    )
  ) then
    raise exception 'Bukti pembayaran tidak ditemukan atau format/ukurannya tidak valid';
  end if;

  select default_amount into v_due
  from public.payment_periods
  where id = p_period_id and is_active;
  if not found then
    raise exception 'Periode iuran tidak aktif atau tidak ditemukan';
  end if;

  insert into public.payments(member_id, period_id, amount_due, amount_paid, status, payment_method)
  values (p_member_id, p_period_id, v_due, 0, 'unpaid', p_payment_method)
  on conflict (member_id, period_id) do update
    set amount_due = excluded.amount_due,
        updated_at = now()
  returning id into v_payment_id;

  insert into public.cash_transactions(
    transaction_date, transaction_type, category, description, amount,
    account_id, member_id, payment_id, payment_method, proof_storage_path, created_by
  ) values (
    coalesce(p_payment_date, current_date), 'income', 'Iuran',
    coalesce(nullif(trim(p_description), ''), 'Pembayaran iuran keluarga'),
    p_amount, p_account_id, p_member_id, v_payment_id, p_payment_method,
    p_proof_storage_path, auth.uid()
  );

  select coalesce(sum(amount), 0) into v_total
  from public.cash_transactions
  where payment_id = v_payment_id
    and transaction_type = 'income'
    and voided_at is null;

  update public.payments
  set amount_paid = v_total,
      status = case when v_total >= amount_due and amount_due > 0 then 'paid'
                    when v_total > 0 then 'partial'
                    else 'unpaid' end,
      paid_at = case when v_total >= amount_due and amount_due > 0 then now() else null end,
      payment_method = p_payment_method,
      proof_storage_path = coalesce(p_proof_storage_path, proof_storage_path),
      updated_at = now()
  where id = v_payment_id;

  return v_payment_id;
end;
$body$;

revoke all on function public.admin_record_family_payment(uuid, uuid, numeric, uuid, date, text, text, text) from public, anon;
grant execute on function public.admin_record_family_payment(uuid, uuid, numeric, uuid, date, text, text, text) to authenticated;

commit;
