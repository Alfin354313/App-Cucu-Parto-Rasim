-- 0006_financial_posting_functions.sql
-- Atomic posting for family dues and cash transactions. Admin-only RPCs.

begin;

create or replace function public.admin_record_family_payment(
  p_member_id uuid,
  p_period_id uuid,
  p_amount numeric,
  p_account_id uuid,
  p_payment_date date default current_date,
  p_payment_method text default null,
  p_description text default null
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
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
  if not exists (select 1 from public.family_members where id = p_member_id and is_active and deleted_at is null) then
    raise exception 'Anggota tidak aktif atau tidak ditemukan';
  end if;
  if not exists (select 1 from public.cash_accounts where id = p_account_id and is_active) then
    raise exception 'Akun kas/bank tidak aktif atau tidak ditemukan';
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
    account_id, member_id, payment_id, payment_method, created_by
  ) values (
    coalesce(p_payment_date, current_date), 'income', 'Iuran',
    coalesce(nullif(trim(p_description), ''), 'Pembayaran iuran keluarga'),
    p_amount, p_account_id, p_member_id, v_payment_id, p_payment_method, auth.uid()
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
      updated_at = now()
  where id = v_payment_id;

  return v_payment_id;
end;
$$;

create or replace function public.admin_void_cash_transaction(
  p_transaction_id uuid,
  p_reason text
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_payment_id uuid;
  v_total numeric(14,2);
begin
  if auth.uid() is null or not public.is_app_admin() then
    raise exception 'Akses ditolak' using errcode = '42501';
  end if;
  if nullif(trim(p_reason), '') is null then
    raise exception 'Alasan pembatalan wajib diisi';
  end if;

  select payment_id into v_payment_id
  from public.cash_transactions
  where id = p_transaction_id and voided_at is null
  for update;
  if not found then
    raise exception 'Transaksi tidak ditemukan atau sudah dibatalkan';
  end if;

  update public.cash_transactions
  set voided_at = now(), voided_by = auth.uid(), void_reason = trim(p_reason)
  where id = p_transaction_id;

  if v_payment_id is not null then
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
        paid_at = case when v_total >= amount_due and amount_due > 0 then paid_at else null end,
        updated_at = now()
    where id = v_payment_id;
  end if;
end;
$$;

create or replace function public.admin_create_cash_transaction(
  p_transaction_type text,
  p_transaction_date date,
  p_category text,
  p_description text,
  p_amount numeric,
  p_account_id uuid,
  p_destination_account_id uuid default null,
  p_member_id uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_id uuid;
begin
  if auth.uid() is null or not public.is_app_admin() then
    raise exception 'Akses ditolak' using errcode = '42501';
  end if;
  if p_transaction_type not in ('income','expense','transfer') then
    raise exception 'Jenis transaksi tidak valid';
  end if;
  if p_amount is null or p_amount <= 0 then
    raise exception 'Nominal harus lebih dari nol';
  end if;
  if nullif(trim(p_category), '') is null or nullif(trim(p_description), '') is null then
    raise exception 'Kategori dan uraian wajib diisi';
  end if;
  if not exists (select 1 from public.cash_accounts where id = p_account_id and is_active) then
    raise exception 'Akun sumber tidak aktif atau tidak ditemukan';
  end if;
  if p_transaction_type = 'transfer' then
    if p_destination_account_id is null or p_destination_account_id = p_account_id then
      raise exception 'Pilih akun tujuan yang berbeda untuk transfer';
    end if;
    if not exists (select 1 from public.cash_accounts where id = p_destination_account_id and is_active) then
      raise exception 'Akun tujuan tidak aktif atau tidak ditemukan';
    end if;
    if p_member_id is not null then
      raise exception 'Transfer internal tidak boleh ditautkan ke anggota';
    end if;
  elsif p_destination_account_id is not null then
    raise exception 'Akun tujuan hanya diisi untuk transfer';
  end if;

  insert into public.cash_transactions(
    transaction_date, transaction_type, category, description, amount,
    account_id, destination_account_id, member_id, created_by
  ) values (
    coalesce(p_transaction_date, current_date), p_transaction_type,
    trim(p_category), trim(p_description), p_amount,
    p_account_id, p_destination_account_id, p_member_id, auth.uid()
  )
  returning id into v_id;

  return v_id;
end;
$$;

revoke all on function public.admin_record_family_payment(uuid, uuid, numeric, uuid, date, text, text) from public, anon;
revoke all on function public.admin_void_cash_transaction(uuid, text) from public, anon;
revoke all on function public.admin_create_cash_transaction(text, date, text, text, numeric, uuid, uuid, uuid) from public, anon;
grant execute on function public.admin_record_family_payment(uuid, uuid, numeric, uuid, date, text, text) to authenticated;
grant execute on function public.admin_void_cash_transaction(uuid, text) to authenticated;
grant execute on function public.admin_create_cash_transaction(text, date, text, text, numeric, uuid, uuid, uuid) to authenticated;

commit;
