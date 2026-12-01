-- =========================================================
-- Metodix · Coordinación también puede crear fichas de partido
--
--   · Crear: los entrenadores del equipo y coordinación del club
--     (coordinación queda como autora de la ficha).
--   · Editar: los entrenadores del equipo, y coordinación SOLO las
--     fichas que ha creado ella. Las de un entrenador, coordinación
--     las sigue viendo en solo lectura.
--   · Apuntes privados: sin cambios. Cada persona solo ve los suyos;
--     coordinación ve sus apuntes y nunca los de un entrenador.
--
-- Necesita fichas-partido.sql. Se puede ejecutar varias veces.
-- =========================================================
drop policy if exists "fichas: crear" on public.fichas_partido;
create policy "fichas: crear" on public.fichas_partido for insert to authenticated
  with check (
    public.entreno_equipo(club_id, equipo)
    or (public.soy_coord_en(club_id) and autor = auth.uid())
  );

drop policy if exists "fichas: editar" on public.fichas_partido;
create policy "fichas: editar" on public.fichas_partido for update to authenticated
  using (
    public.entreno_equipo(club_id, equipo)
    or (public.soy_coord_en(club_id) and autor = auth.uid())
  )
  with check (
    public.entreno_equipo(club_id, equipo)
    or (public.soy_coord_en(club_id) and autor = auth.uid())
  );

-- Comprobación: deben salir las dos reglas
select policyname, cmd from pg_policies where tablename = 'fichas_partido' and cmd in ('INSERT', 'UPDATE') order by 1;
