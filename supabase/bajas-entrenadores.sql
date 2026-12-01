-- =========================================================
-- Metodix · Baja de un entrenador
--
-- Coordinación elige entre:
--   · '30dias'     → durante 30 días el entrenador solo puede CONSULTAR
--                    y descargar sus fichas y sus apuntes privados. Pasado
--                    ese plazo se borra solo (reloj diario de pg_cron).
--   · 'definitiva' → se borra en el momento.
-- Borrar = sus apuntes privados de ESE club y su pertenencia al club.
-- Si no está en ningún otro club, se borra también su cuenta.
-- En los dos casos las fichas de partido se quedan en el club (sin apuntes).
--
-- Necesita fichas-partido.sql. Se puede ejecutar varias veces.
-- =========================================================

alter table public.miembros add column if not exists baja_hasta timestamptz;

-- ¿Estoy de baja en este club?
create or replace function public.en_baja(c uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from miembros where user_id = auth.uid() and club_id = c and baja_hasta is not null)
$$;
grant execute on function public.en_baja(uuid) to authenticated;

-- El entrenador ve siempre sus propias fichas (también durante la baja), pero no las puede editar
drop policy if exists "fichas: las mias" on public.fichas_partido;
create policy "fichas: las mias" on public.fichas_partido for select to authenticated
  using (autor = auth.uid() and public.es_miembro(club_id));

-- Apuntes privados: leer siempre los míos; escribir solo si no estoy de baja
drop policy if exists "apuntes: solo los mios" on public.apuntes_privados;
drop policy if exists "apuntes: leer los mios" on public.apuntes_privados;
create policy "apuntes: leer los mios" on public.apuntes_privados for select to authenticated
  using (user_id = auth.uid() and public.es_miembro(club_id));
drop policy if exists "apuntes: escribir los mios" on public.apuntes_privados;
create policy "apuntes: escribir los mios" on public.apuntes_privados for insert to authenticated
  with check (user_id = auth.uid() and public.es_miembro(club_id) and not public.en_baja(club_id));
drop policy if exists "apuntes: cambiar los mios" on public.apuntes_privados;
create policy "apuntes: cambiar los mios" on public.apuntes_privados for update to authenticated
  using (user_id = auth.uid() and public.es_miembro(club_id) and not public.en_baja(club_id))
  with check (user_id = auth.uid() and public.es_miembro(club_id) and not public.en_baja(club_id));

-- Sus documentos (sesiones, etc.): durante la baja, solo lectura
drop policy if exists "lo mio" on public.docs;
drop policy if exists "lo mio: leer" on public.docs;
create policy "lo mio: leer" on public.docs for select to authenticated
  using (public.es_miembro(club_id) and (path like 'cuentas/' || auth.uid()::text || '/%' or path = 'solicitudes/' || auth.uid()::text));
drop policy if exists "lo mio: escribir" on public.docs;
create policy "lo mio: escribir" on public.docs for all to authenticated
  using (public.es_miembro(club_id) and not public.en_baja(club_id) and (path like 'cuentas/' || auth.uid()::text || '/%' or path = 'solicitudes/' || auth.uid()::text))
  with check (public.es_miembro(club_id) and not public.en_baja(club_id) and (path like 'cuentas/' || auth.uid()::text || '/%' or path = 'solicitudes/' || auth.uid()::text));

-- Borrado final (lo usan la baja definitiva y el reloj de los 30 días)
create or replace function public.borrar_entrenador_club(c uuid, u uuid) returns void
language plpgsql security definer set search_path = public, auth as $$
declare correo text;
begin
  select email into correo from auth.users where id = u;
  delete from apuntes_privados where user_id = u and club_id = c;
  update docs set data = jsonb_set(data, '{entrenadores}', coalesce(data->'entrenadores', '{}'::jsonb) - u::text)
    where club_id = c and path = 'config/asignaciones';
  delete from docs where club_id = c and path = 'solicitudes/' || u::text;
  if correo is not null then delete from invitaciones where club_id = c and lower(email) = lower(correo); end if;
  delete from miembros where user_id = u and club_id = c;
  -- Si ya no pertenece a ningún club, se borra la cuenta entera
  if not exists (select 1 from miembros where user_id = u) then
    delete from auth.users where id = u;
  end if;
end $$;
revoke all on function public.borrar_entrenador_club(uuid, uuid) from public, anon, authenticated;

-- Lo llama coordinación desde la web
create or replace function public.dar_baja_entrenador(c uuid, u uuid, modo text) returns json
language plpgsql security definer set search_path = public as $$
declare m miembros; hasta timestamptz;
begin
  if not public.soy_coord_en(c) then raise exception 'Solo coordinación puede dar de baja'; end if;
  if u = auth.uid() then raise exception 'No puedes darte de baja a ti mismo desde aquí'; end if;
  select * into m from miembros where user_id = u and club_id = c;
  if not found then raise exception 'Ese entrenador no está en el club'; end if;
  if m.rol <> 'entrenador' then raise exception 'Solo se puede dar de baja a entrenadores'; end if;
  if modo = 'definitiva' then
    perform public.borrar_entrenador_club(c, u);
    return json_build_object('modo', 'definitiva');
  elsif modo = '30dias' then
    hasta := now() + interval '30 days';
    update miembros set baja_hasta = hasta where user_id = u and club_id = c;
    -- Deja de tener equipo: ya no puede editar fichas, partidos ni sesiones
    update docs set data = jsonb_set(data, '{entrenadores}', coalesce(data->'entrenadores', '{}'::jsonb) - u::text)
      where club_id = c and path = 'config/asignaciones';
    return json_build_object('modo', '30dias', 'hasta', hasta);
  end if;
  raise exception 'Modo de baja no válido';
end $$;
grant execute on function public.dar_baja_entrenador(uuid, uuid, text) to authenticated;

-- Entrenadores de baja del club (para la pantalla de coordinación)
create or replace function public.bajas_club(c uuid) returns json
language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(json_build_object('user_id', user_id, 'nombre', nombre, 'hasta', baja_hasta) order by baja_hasta), '[]'::json)
  from miembros where club_id = c and baja_hasta is not null and public.soy_coord_en(c)
$$;
grant execute on function public.bajas_club(uuid) to authenticated;

-- Mi baja en este club (null si no estoy de baja)
create or replace function public.mi_baja(c uuid) returns timestamptz
language sql stable security definer set search_path = public as $$
  select baja_hasta from miembros where user_id = auth.uid() and club_id = c
$$;
grant execute on function public.mi_baja(uuid) to authenticated;

-- Lo que hace el reloj cada noche: borra las bajas cuyo plazo ya ha pasado
create or replace function public.ejecutar_bajas() returns integer
language plpgsql security definer set search_path = public as $$
declare r record; n integer := 0;
begin
  for r in select user_id, club_id from miembros where baja_hasta is not null and baja_hasta <= now() loop
    perform public.borrar_entrenador_club(r.club_id, r.user_id); n := n + 1;
  end loop;
  return n;
end $$;
revoke all on function public.ejecutar_bajas() from public, anon, authenticated;

-- Reloj diario (pg_cron, gratis en Supabase): todos los días a las 03:15 (hora UTC)
create extension if not exists pg_cron;
select cron.unschedule(jobid) from cron.job where jobname = 'metodix-bajas';
select cron.schedule('metodix-bajas', '15 3 * * *', 'select public.ejecutar_bajas()');

-- Comprobación: debe salir una fila «metodix-bajas | 15 3 * * *»
select jobname, schedule from cron.job where jobname = 'metodix-bajas';
