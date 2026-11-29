-- Exercise illustrations are already publicly served. Coach uploads share that catalog bucket.
update storage.buckets set file_size_limit = 26214400,
  allowed_mime_types = array['image/gif','image/webp','image/jpeg','video/mp4','video/webm']
where id = 'exercise-media';

create policy captain_exercise_media_read on storage.objects for select to authenticated
  using (bucket_id = 'exercise-media' and starts_with(name, (select auth.uid())::text || '/'));
create policy captain_exercise_media_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'exercise-media'
    and starts_with(name, (select auth.uid())::text || '/')
    and name !~ '(^|/)\.\.(/|$)'
    and exists (select 1 from public.profiles where id = (select auth.uid())
      and role = 'captain' and captain_status = 'approved' and suspended_at is null));
create policy captain_exercise_media_delete on storage.objects for delete to authenticated
  using (bucket_id = 'exercise-media'
    and starts_with(name, (select auth.uid())::text || '/')
    and exists (select 1 from public.profiles where id = (select auth.uid())
      and role = 'captain' and captain_status = 'approved' and suspended_at is null));
