-- Metodix · Imágenes de ejercicios en almacenamiento privado
-- Carpeta = id del club: solo los miembros de ese club (y la administración) pueden verlas.
insert into storage.buckets (id, name, public) values ('ejercicios', 'ejercicios', false)
on conflict (id) do update set public = false;

drop policy if exists "ver imagenes de mi club" on storage.objects;
create policy "ver imagenes de mi club" on storage.objects for select to authenticated
  using (bucket_id = 'ejercicios' and (public.is_admin() or exists (
    select 1 from public.miembros m where m.user_id = auth.uid() and m.club_id::text = (storage.foldername(name))[1])));

drop policy if exists "admin sube imagenes" on storage.objects;
create policy "admin sube imagenes" on storage.objects for insert to authenticated
  with check (bucket_id = 'ejercicios' and public.is_admin());
drop policy if exists "admin cambia imagenes" on storage.objects;
create policy "admin cambia imagenes" on storage.objects for update to authenticated
  using (bucket_id = 'ejercicios' and public.is_admin()) with check (bucket_id = 'ejercicios' and public.is_admin());
drop policy if exists "admin borra imagenes" on storage.objects;
create policy "admin borra imagenes" on storage.objects for delete to authenticated
  using (bucket_id = 'ejercicios' and public.is_admin());

select id, public from storage.buckets where id = 'ejercicios';
