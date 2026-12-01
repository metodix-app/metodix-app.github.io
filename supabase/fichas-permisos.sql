-- =========================================================
-- Metodix · Permisos de la web sobre las tablas de la ficha de partido
--
-- En este proyecto de Supabase las tablas nuevas no dan permiso a la web
-- por defecto (hay que darlo a mano, como en esquema.sql y multiclub.sql).
-- Sin esto, Metodix dice «falta aplicar fichas-partido.sql».
-- Las reglas de quién ve qué (RLS) siguen mandando: esto solo abre la puerta;
-- cada fila la sigue filtrando la base de datos.
-- Sin «delete»: nadie borra fichas ni apuntes desde la web.
-- Se puede ejecutar varias veces.
-- =========================================================
grant select, insert, update on public.fichas_partido to authenticated;
grant select, insert, update on public.apuntes_privados to authenticated;
notify pgrst, 'reload schema';

-- Comprobación: deben salir 6 filas (SELECT, INSERT y UPDATE en cada tabla)
select table_name, privilege_type from information_schema.role_table_grants
where grantee = 'authenticated' and table_name in ('fichas_partido', 'apuntes_privados')
  and privilege_type in ('SELECT', 'INSERT', 'UPDATE', 'DELETE') order by 1, 2;
