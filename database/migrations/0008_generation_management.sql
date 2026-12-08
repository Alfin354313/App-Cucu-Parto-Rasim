-- 0008_generation_management.sql

begin;

alter table public.family_generations
  add column if not exists is_active boolean not null default true,
  add column if not exists updated_at timestamptz not null default now();

create index if not exists family_generations_active_order_idx
  on public.family_generations(generation_number)
  where is_active = true;

commit;
