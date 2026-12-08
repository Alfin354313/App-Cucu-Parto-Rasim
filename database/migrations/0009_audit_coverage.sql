-- 0009_audit_coverage.sql
-- Expand append-only activity logging to supporting configuration tables.

begin;

drop trigger if exists audit_family_generations on public.family_generations;
create trigger audit_family_generations
after insert or update or delete on public.family_generations
for each row execute function public.write_activity_audit();

drop trigger if exists audit_payment_periods on public.payment_periods;
create trigger audit_payment_periods
after insert or update or delete on public.payment_periods
for each row execute function public.write_activity_audit();

drop trigger if exists audit_cash_accounts on public.cash_accounts;
create trigger audit_cash_accounts
after insert or update or delete on public.cash_accounts
for each row execute function public.write_activity_audit();

drop trigger if exists audit_family_document_members on public.family_document_members;
create trigger audit_family_document_members
after insert or update or delete on public.family_document_members
for each row execute function public.write_activity_audit();

commit;
