-- 0005_storage_metadata_and_relationship_indexes.sql
-- Apply after 0004_integrity_audit_and_balances.sql.

begin;

alter table public.family_documents
  add column if not exists storage_path text,
  add column if not exists file_size_bytes bigint check (file_size_bytes is null or file_size_bytes >= 0),
  add column if not exists checksum_sha256 text,
  add column if not exists uploaded_at timestamptz not null default now();

alter table public.payments
  add column if not exists proof_storage_path text;

alter table public.cash_transactions
  add column if not exists proof_storage_path text;

-- Sibling links are also symmetric and should be stored once per pair.
create unique index if not exists family_relationships_sibling_pair_unique
on public.family_relationships (
  least(from_member_id, to_member_id),
  greatest(from_member_id, to_member_id)
)
where relationship_type = 'sibling';

commit;
