-- Private bucket for receipt log photos (path: {user_id}/{receipt_id}/...)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'proofs',
  'proofs',
  false,
  5242880,
  array['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif', 'image/heic', 'application/octet-stream']::text[]
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy "proofs_select_own_folder"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'proofs'
  and (storage.foldername(name))[1] = auth.uid()::text
);

create policy "proofs_insert_own_folder"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'proofs'
  and (storage.foldername(name))[1] = auth.uid()::text
);

create policy "proofs_update_own_folder"
on storage.objects
for update
to authenticated
using (
  bucket_id = 'proofs'
  and (storage.foldername(name))[1] = auth.uid()::text
)
with check (
  bucket_id = 'proofs'
  and (storage.foldername(name))[1] = auth.uid()::text
);

create policy "proofs_delete_own_folder"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'proofs'
  and (storage.foldername(name))[1] = auth.uid()::text
);
