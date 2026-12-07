-- Private Supabase Storage bucket for family photos and documents.
-- Apply after 0001_initial_schema.sql. Files remain private; access is via authenticated policies.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'family-documents',
  'family-documents',
  false,
  10485760,
  array['image/jpeg','image/png','image/webp','application/pdf','video/mp4']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Authenticated family users can view files. Upload/update/delete is limited
-- to users whose profile role is admin. Tighten read rules if some files are private.
create policy "family users can read family documents"
on storage.objects for select to authenticated
using (bucket_id = 'family-documents');

create policy "admins can upload family documents"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'family-documents'
  and exists (
    select 1 from public.user_profiles p
    where p.id = auth.uid() and p.role = 'admin'
  )
);

create policy "admins can update family documents"
on storage.objects for update to authenticated
using (
  bucket_id = 'family-documents'
  and exists (
    select 1 from public.user_profiles p
    where p.id = auth.uid() and p.role = 'admin'
  )
)
with check (
  bucket_id = 'family-documents'
  and exists (
    select 1 from public.user_profiles p
    where p.id = auth.uid() and p.role = 'admin'
  )
);

create policy "admins can delete family documents"
on storage.objects for delete to authenticated
using (
  bucket_id = 'family-documents'
  and exists (
    select 1 from public.user_profiles p
    where p.id = auth.uid() and p.role = 'admin'
  )
);
