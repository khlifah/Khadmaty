insert into storage.buckets (id, name, public)
values
  ('avatars', 'avatars', false),
  ('service-images', 'service-images', false),
  ('provider-documents', 'provider-documents', false)
on conflict (id) do nothing;

drop policy if exists "avatars_select" on storage.objects;
create policy "avatars_select"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'avatars'
);

drop policy if exists "avatars_insert" on storage.objects;
create policy "avatars_insert"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'avatars'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "avatars_update" on storage.objects;
create policy "avatars_update"
on storage.objects
for update
to authenticated
using (
  bucket_id = 'avatars'
  and (
    (storage.foldername(name))[1] = auth.uid()::text
    or public.is_admin()
  )
)
with check (
  bucket_id = 'avatars'
  and (
    (storage.foldername(name))[1] = auth.uid()::text
    or public.is_admin()
  )
);

drop policy if exists "avatars_delete" on storage.objects;
create policy "avatars_delete"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'avatars'
  and (
    (storage.foldername(name))[1] = auth.uid()::text
    or public.is_admin()
  )
);

drop policy if exists "service_images_select" on storage.objects;
create policy "service_images_select"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'service-images'
);

drop policy if exists "service_images_insert" on storage.objects;
create policy "service_images_insert"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'service-images'
  and (
    (storage.foldername(name))[1] = auth.uid()::text
    or public.is_admin()
  )
);

drop policy if exists "service_images_update" on storage.objects;
create policy "service_images_update"
on storage.objects
for update
to authenticated
using (
  bucket_id = 'service-images'
  and (
    (storage.foldername(name))[1] = auth.uid()::text
    or public.is_admin()
  )
)
with check (
  bucket_id = 'service-images'
  and (
    (storage.foldername(name))[1] = auth.uid()::text
    or public.is_admin()
  )
);

drop policy if exists "service_images_delete" on storage.objects;
create policy "service_images_delete"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'service-images'
  and (
    (storage.foldername(name))[1] = auth.uid()::text
    or public.is_admin()
  )
);

drop policy if exists "provider_documents_select" on storage.objects;
create policy "provider_documents_select"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'provider-documents'
  and (
    (storage.foldername(name))[1] = auth.uid()::text
    or public.is_admin()
  )
);

drop policy if exists "provider_documents_insert" on storage.objects;
create policy "provider_documents_insert"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'provider-documents'
  and (
    (storage.foldername(name))[1] = auth.uid()::text
    or public.is_admin()
  )
);

drop policy if exists "provider_documents_update" on storage.objects;
create policy "provider_documents_update"
on storage.objects
for update
to authenticated
using (
  bucket_id = 'provider-documents'
  and (
    (storage.foldername(name))[1] = auth.uid()::text
    or public.is_admin()
  )
)
with check (
  bucket_id = 'provider-documents'
  and (
    (storage.foldername(name))[1] = auth.uid()::text
    or public.is_admin()
  )
);

drop policy if exists "provider_documents_delete" on storage.objects;
create policy "provider_documents_delete"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'provider-documents'
  and (
    (storage.foldername(name))[1] = auth.uid()::text
    or public.is_admin()
  )
);
