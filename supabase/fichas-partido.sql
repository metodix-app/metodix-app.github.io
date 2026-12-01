-- =========================================================
-- Metodix · Ficha de partido
--
--   · fichas_partido   → la ficha de cada partido (sistemas, goles,
--                        valoraciones, rival...). La escriben los
--                        entrenadores del equipo; coordinación del club
--                        solo la puede LEER. No se borra al irse el
--                        entrenador: se queda en el club.
--   · apuntes_privados → los apuntes de cada entrenador sobre un
--                        partido. Solo los puede leer y escribir quien
--                        los escribió. Ni coordinación ni el admin de
--                        Metodix tienen ninguna regla que les deje verlos.
--
-- Necesita partidos.sql (función entreno_equipo) y varios-clubes.sql
-- (funciones es_miembro y soy_coord_en). Se puede ejecutar varias veces.
-- =========================================================

create table if not exists public.fichas_partido (
  club_id      uuid not null references public.clubs on delete cascade,
  partido_id   text not null,                 -- el mismo id que docs 'partidos/<id>'
  equipo       text not null,
  rival        text not null default '',      -- nombre del rival normalizado (enlaza ida y vuelta)
  temporada    text not null,                 -- p. ej. '2026-27' (de julio a junio)
  fecha        date,
  data         jsonb not null default '{}'::jsonb,
  estado       text not null default 'borrador' check (estado in ('borrador', 'cerrada')),
  autor        uuid,                          -- sin referencia a la cuenta: la ficha se queda aunque se borre
  autor_nombre text not null default '',
  cerrada_en   timestamptz,
  actualizado  timestamptz not null default now(),
  primary key (club_id, partido_id)
);
create index if not exists fichas_partido_rival on public.fichas_partido (club_id, equipo, temporada, rival);
alter table public.fichas_partido enable row level security;

drop policy if exists "fichas: leer" on public.fichas_partido;
create policy "fichas: leer" on public.fichas_partido for select to authenticated
  using (public.soy_coord_en(club_id) or public.entreno_equipo(club_id, equipo));

drop policy if exists "fichas: crear" on public.fichas_partido;
create policy "fichas: crear" on public.fichas_partido for insert to authenticated
  with check (public.entreno_equipo(club_id, equipo));

drop policy if exists "fichas: editar" on public.fichas_partido;
create policy "fichas: editar" on public.fichas_partido for update to authenticated
  using (public.entreno_equipo(club_id, equipo))
  with check (public.entreno_equipo(club_id, equipo));
-- Sin regla de borrar: nadie puede borrar una ficha desde la web.

create table if not exists public.apuntes_privados (
  user_id     uuid not null references auth.users on delete cascade,
  club_id     uuid not null references public.clubs on delete cascade,
  partido_id  text not null,
  texto       text not null default '' check (char_length(texto) <= 5000),
  actualizado timestamptz not null default now(),
  primary key (user_id, club_id, partido_id)
);
alter table public.apuntes_privados enable row level security;

drop policy if exists "apuntes: solo los mios" on public.apuntes_privados;
create policy "apuntes: solo los mios" on public.apuntes_privados for all to authenticated
  using (user_id = auth.uid() and public.es_miembro(club_id))
  with check (user_id = auth.uid() and public.es_miembro(club_id));

-- Comprobación (debe salir: fichas_partido | true y apuntes_privados | true)
select relname, relrowsecurity from pg_class where relname in ('fichas_partido', 'apuntes_privados');
