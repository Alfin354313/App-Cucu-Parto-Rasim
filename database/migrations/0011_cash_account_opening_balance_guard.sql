-- 0011_cash_account_opening_balance_guard.sql

begin;

create or replace function public.prevent_opening_balance_change_after_activity()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $body$
begin
  if new.opening_balance is distinct from old.opening_balance
     and exists (
       select 1
       from public.cash_transactions t
       where t.account_id = old.id
          or t.destination_account_id = old.id
     ) then
    raise exception 'Saldo awal tidak dapat diubah setelah akun memiliki transaksi. Catat koreksi sebagai transaksi penyesuaian.';
  end if;
  return new;
end;
$body$;

drop trigger if exists cash_account_opening_balance_guard on public.cash_accounts;
create trigger cash_account_opening_balance_guard
before update of opening_balance on public.cash_accounts
for each row execute function public.prevent_opening_balance_change_after_activity();

commit;
