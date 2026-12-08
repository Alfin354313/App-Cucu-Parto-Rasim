-- 0007_events_and_document_archiving.sql

begin;

alter table public.family_events
  add column if not exists updated_at timestamptz not null default now(),
  add column if not exists deleted_at timestamptz;

alter table public.family_documents
  add column if not exists deleted_at timestamptz;

drop policy if exists events_family_read on public.family_events;
create policy events_family_read on public.family_events
for select to authenticated using (deleted_at is null or public.is_app_admin());

drop policy if exists documents_family_read on public.family_documents;
create policy documents_family_read on public.family_documents
for select to authenticated using (deleted_at is null or public.is_app_admin());

create index if not exists family_events_date_idx
  on public.family_events(event_date desc)
  where deleted_at is null;

create index if not exists family_documents_uploaded_idx
  on public.family_documents(uploaded_at desc)
  where deleted_at is null;

drop trigger if exists audit_family_events on public.family_events;
create trigger audit_family_events
after insert or update or delete on public.family_events
for each row execute function public.write_activity_audit();

commit;
