-- Initial schema for Buku Keluarga Digital Cucu Parto Rasim.
-- Apply only to a dedicated Supabase project after reviewing access requirements.

create extension if not exists pgcrypto;

create table if not exists public.user_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  role text not null default 'family_member' check (role in ('admin','family_member')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.family_generations (
  id uuid primary key default gen_random_uuid(),
  generation_number integer not null unique check (generation_number > 0),
  label text not null,
  description text,
  created_at timestamptz not null default now()
);

create table if not exists public.family_members (
  id uuid primary key default gen_random_uuid(),
  member_code text unique,
  full_name text not null,
  nickname text,
  gender text check (gender in ('male','female','other','unknown')),
  birth_place text,
  birth_date date,
  death_date date,
  address text,
  phone text,
  email text,
  generation_id uuid references public.family_generations(id) on delete set null,
  photo_drive_file_id text,
  photo_url text,
  notes text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table if not exists public.family_relationships (
  id uuid primary key default gen_random_uuid(),
  from_member_id uuid not null references public.family_members(id) on delete restrict,
  to_member_id uuid not null references public.family_members(id) on delete restrict,
  relationship_type text not null check (relationship_type in ('parent','spouse','sibling')),
  valid_from date,
  valid_until date,
  notes text,
  created_at timestamptz not null default now(),
  check (from_member_id <> to_member_id),
  unique (from_member_id, to_member_id, relationship_type)
);

create table if not exists public.payment_periods (
  id uuid primary key default gen_random_uuid(),
  period_name text not null,
  starts_on date not null,
  ends_on date not null,
  default_amount numeric(14,2) not null default 0 check (default_amount >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  check (ends_on >= starts_on),
  unique (period_name, starts_on)
);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.family_members(id) on delete restrict,
  period_id uuid not null references public.payment_periods(id) on delete restrict,
  amount_due numeric(14,2) not null default 0 check (amount_due >= 0),
  amount_paid numeric(14,2) not null default 0 check (amount_paid >= 0),
  paid_at timestamptz,
  payment_method text,
  status text not null default 'unpaid' check (status in ('paid','unpaid','partial','not_required','deferred')),
  proof_drive_file_id text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (member_id, period_id)
);

create table if not exists public.cash_accounts (
  id uuid primary key default gen_random_uuid(),
  account_name text not null,
  account_type text not null check (account_type in ('cash','bank','other')),
  opening_balance numeric(14,2) not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.cash_transactions (
  id uuid primary key default gen_random_uuid(),
  transaction_number text unique,
  transaction_date date not null default current_date,
  transaction_type text not null check (transaction_type in ('income','expense','transfer')),
  category text not null,
  description text not null,
  amount numeric(14,2) not null check (amount > 0),
  account_id uuid references public.cash_accounts(id) on delete restrict,
  destination_account_id uuid references public.cash_accounts(id) on delete restrict,
  member_id uuid references public.family_members(id) on delete set null,
  payment_id uuid references public.payments(id) on delete set null,
  payment_method text,
  proof_drive_file_id text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  check (
    (transaction_type = 'transfer' and destination_account_id is not null and account_id is not null and destination_account_id <> account_id)
    or (transaction_type <> 'transfer' and destination_account_id is null)
  )
);

create table if not exists public.family_events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  event_category text not null,
  event_date date,
  location text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.family_documents (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  category text not null,
  file_name text,
  mime_type text,
  drive_file_id text,
  drive_url text,
  event_id uuid references public.family_events(id) on delete set null,
  uploaded_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.family_document_members (
  document_id uuid not null references public.family_documents(id) on delete cascade,
  member_id uuid not null references public.family_members(id) on delete cascade,
  primary key (document_id, member_id)
);

create table if not exists public.family_drive_settings (
  id uuid primary key default gen_random_uuid(),
  root_folder_id text,
  root_folder_name text not null default 'BUKU KELUARGA DIGITAL CUCU PARTO RASIM',
  configured_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.activity_logs (
  id bigint generated always as identity primary key,
  actor_id uuid references auth.users(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_family_members_name on public.family_members using gin (to_tsvector('simple', full_name));
create index if not exists idx_family_members_generation on public.family_members(generation_id);
create index if not exists idx_relationships_from on public.family_relationships(from_member_id);
create index if not exists idx_relationships_to on public.family_relationships(to_member_id);
create index if not exists idx_payments_period on public.payments(period_id);
create index if not exists idx_payments_member on public.payments(member_id);
create index if not exists idx_cash_transactions_date on public.cash_transactions(transaction_date desc);
create index if not exists idx_documents_category on public.family_documents(category);

-- All tables are protected by RLS. These are temporary authenticated read policies;
-- migration 0003 replaces them with final Admin/Anggota least-privilege policies.
alter table public.user_profiles enable row level security;
alter table public.family_generations enable row level security;
alter table public.family_members enable row level security;
alter table public.family_relationships enable row level security;
alter table public.payment_periods enable row level security;
alter table public.payments enable row level security;
alter table public.cash_accounts enable row level security;
alter table public.cash_transactions enable row level security;
alter table public.family_events enable row level security;
alter table public.family_documents enable row level security;
alter table public.family_document_members enable row level security;
alter table public.family_drive_settings enable row level security;
alter table public.activity_logs enable row level security;

create policy "users read own profile" on public.user_profiles
for select to authenticated using (id = auth.uid());

create policy "authenticated users read family generations" on public.family_generations
for select to authenticated using (true);
create policy "authenticated users read family members" on public.family_members
for select to authenticated using (deleted_at is null);
create policy "authenticated users read relationships" on public.family_relationships
for select to authenticated using (true);
create policy "authenticated users read payment periods" on public.payment_periods
for select to authenticated using (true);
create policy "authenticated users read own payments" on public.payments
for select to authenticated using (
  exists (select 1 from public.user_profiles p where p.id = auth.uid() and p.role = 'admin')
);
create policy "authenticated users read cash accounts" on public.cash_accounts
for select to authenticated using (
  exists (select 1 from public.user_profiles p where p.id = auth.uid() and p.role = 'admin')
);
create policy "authenticated users read cash transactions" on public.cash_transactions
for select to authenticated using (
  exists (select 1 from public.user_profiles p where p.id = auth.uid() and p.role = 'admin')
);
create policy "authenticated users read events" on public.family_events
for select to authenticated using (true);
create policy "authenticated users read documents" on public.family_documents
for select to authenticated using (true);
create policy "authenticated users read document links" on public.family_document_members
for select to authenticated using (true);
create policy "admins read drive settings" on public.family_drive_settings
for select to authenticated using (
  exists (select 1 from public.user_profiles p where p.id = auth.uid() and p.role = 'admin')
);
create policy "admins read activity logs" on public.activity_logs
for select to authenticated using (
  exists (select 1 from public.user_profiles p where p.id = auth.uid() and p.role = 'admin')
);

-- Intentionally no client-side write policies yet. Writes must be introduced
-- through validated server actions/RPCs after the administrator bootstrap flow is configured.
