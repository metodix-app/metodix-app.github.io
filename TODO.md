# Pendiente (TODO)

Mejoras que hemos dejado para más adelante, para no hacer propuestas (PR) demasiado grandes.
Cuando se haga una, se borra de esta lista en la misma PR.

## Estilos y colores
- [ ] Actualizar colores de cada equipo en un fichero individual. La idea es que cada equipo sobreescriba algunos colores base de la aplicacion.
  - Hoy los calcula `aplicaTema` en `js/supabase/acceso.js` a partir de los dos colores del club y los escribe en `<html>`.
  - Quedan unos 85 colores escritos directamente en los archivos de `js/` (sobre todo en `aplicaTema` y en estilos dentro del código).
- [ ] Compatibilidad del CSS anidado: los navegadores antiguos (Safari anterior a iOS 17.2) no entienden el anidado. Valorar que `herramientas/juntar.mjs` (o un paso de publicación) lo aplane en la versión publicada.
- [ ] Dar nombres de uso a los colores de la paleta de `css/colores.css` (hoy se llaman por tono y luminosidad, por ejemplo `--c-azul-10`).

## Pruebas
- [ ] Ampliar las pruebas automáticas a más pantallas (ficha de partido, evaluación, panel de administración).
- [ ] Revisar los avisos de accesibilidad (axe) cuando haya tiempo. Son una recomendación, no bloquean: los colores de los clubes no se eligieron pensando en el contraste.
- [ ] Pruebas de permisos en Supabase: un usuario del club A no puede leer datos del club B.
