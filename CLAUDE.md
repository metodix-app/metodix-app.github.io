# Metodix · reglas para trabajar en este proyecto

Metodix es la plataforma de metodología y sesiones de fútbol formativo de Carlos Sánchez García (admin de Metodix y coordinador del Cimadevilla CF). Carlos no es programador: explícale cada paso en lenguaje sencillo y en español.

## Cómo está hecho
- Una sola página: `index.html` es el esqueleto; los estilos están en `css/` y el código en `js/`, cargados en orden (ver «Estructura de carpetas» en el README). `herramientas/juntar.mjs` genera la versión de un solo archivo en `dist/`. Se publica con GitHub Pages en https://metodix-app.github.io desde la rama `main` de `metodix-app/metodix-app.github.io`.
- Datos y cuentas en Supabase (proyecto `rnbqhzoxmvavktleiblc`): tabla `docs` (documentos por club y ruta), `clubs`, `miembros`, `ejercicios`, `config_general`, `invitaciones`, `admins`. Permisos con RLS y funciones `security definer` en `supabase/*.sql`.
- Correo con Brevo (SMTP configurado en Supabase).

## Cómo trabajamos
- Cada cambio va en una rama y una propuesta (PR) contra `main`. Carlos la revisa y la fusiona él. Nunca se sube nada directo a `main`.
- Antes de programar una función nueva, explica qué vas a cambiar y espera su visto bueno.
- Antes de publicar, pruébalo en local (Playwright con Supabase simulado y datos inventados) y enséñale capturas. No digas que algo funciona si no lo has comprobado.
- Los cambios de base de datos van en un archivo `.sql` nuevo dentro de `supabase/`. No reescribas los anteriores. Avisa antes de borrar o renombrar tablas o columnas.
- No se toca nada de Gestiona Club.
- Todo debe seguir siendo gratuito; nada de claves de API de pago ni IA dentro de la app.

## Reglas que no se saltan
- **Menores:** el repositorio es público. Nunca pongas nombres, fotos, correos, plantillas, sesiones ni evaluaciones reales en el código, los archivos, los commits, las capturas ni las PR. Esos datos solo viven en Supabase y se cargan por el editor SQL. En pruebas, solo datos inventados.
- **Claves:** no subas contraseñas, claves SMTP, tokens ni `.env`. Las contraseñas y claves las escribe siempre Carlos.
- **Contenido de terceros:** no metas en el repositorio fichas, ebooks, dosieres, textos ni imágenes de terceros (tampoco de MetodoFutbol). Si un club tiene material propio con derechos, va en la base de datos o en almacenamiento privado, visible solo para ese club.
- **Metodología:** la planificación (mesociclos, principios, días) la configura cada club desde Coordinación. No se fija en el código. Un club sin planificación solo ve sus categorías, días, partidos y plantilla.
- **Permisos:** cada club ve solo sus datos y se comprueba en el servidor (RLS), no solo en la pantalla.
- **Móvil primero:** poco scroll, tarjetas y ventanas emergentes.
- Lo relacionado con Claude (revisar propuestas de ejercicios) solo lo ve Carlos como admin; los entrenadores solo ven «Proponer un ejercicio».

## Comprobaciones antes de dar algo por terminado
1. Sintaxis del JavaScript de los archivos de `js/` sin errores, y `node herramientas/juntar.mjs` funciona.
   También `npm run lint:css` y `npm test` sin errores (GitHub los pasa solo en cada PR).
2. Prueba en local con datos inventados de las pantallas tocadas (claro y oscuro, móvil y escritorio).
3. Si hay SQL nuevo: aplicado en Supabase y comprobado con una consulta.
4. Capturas para Carlos y PR abierta con explicación sencilla.
