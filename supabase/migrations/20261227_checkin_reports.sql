begin;
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('check-in-reports', 'check-in-reports', false, 10485760,
  array['application/pdf','image/jpeg','image/png']);
create policy "Patients upload their own check-in reports" on storage.objects
for insert to authenticated with check (
  bucket_id = 'check-in-reports' and owner_id = (select auth.uid()::text)
  and (storage.foldername(name))[1] = (select auth.uid()::text)
);
create policy "Patients view their own check-in reports" on storage.objects
for select to authenticated using (
  bucket_id = 'check-in-reports' and owner_id = (select auth.uid()::text)
  and (storage.foldername(name))[1] = (select auth.uid()::text)
);
create policy "Patients remove their own check-in reports" on storage.objects
for delete to authenticated using (
  bucket_id = 'check-in-reports' and owner_id = (select auth.uid()::text)
  and (storage.foldername(name))[1] = (select auth.uid()::text)
);
commit;
