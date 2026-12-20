# Metodix

Plataforma de metodología para clubes de fútbol formativo: banco de tareas con diagramas, borradores de sesión por mesociclo, plantillas, asistencia, evaluación y valoración.

- **Web:** https://metodix-app.github.io/

## Cómo está hecha

| Pieza | Dónde | Qué hace |
| --- | --- | --- |
| `index.html` | este repositorio | Esqueleto de la página: carga los estilos y el código en orden |
| `css/` | este repositorio | Estilos, separados por apartados |
| `js/` | este repositorio | Código de la aplicación, separado por apartados |
| `herramientas/juntar.mjs` | este repositorio | Junta todo en un solo archivo HTML (versión de antes) |
| Imágenes de ejercicios | Supabase Storage (privado, por club) | Diagramas de las tareas |
| Supabase | supabase.com (proyecto Metodix) | Usuarios, clubes, banco de ejercicios, configuración y datos guardados |
| `supabase/esquema.sql` | este repositorio | Tablas básicas y reglas de permisos |
| `supabase/multiclub.sql` | este repositorio | Administradores, banco de ejercicios, configuración general y alta de clubes |
| `supabase/datos/` | este repositorio | Configuración general y programación del Cimadevilla (copia de referencia) |

## Estructura de carpetas

```
index.html                 esqueleto: cabecera, estilos y scripts (en este orden)
css/
  colores.css              todos los colores: paleta, tema claro y modo oscuro (se carga primero)
  base.css                 tipografía, tarjetas, botones…
  temas.css                tema Metodix y colores de cada club
  menu-usuario.css         menú de usuario
  modo-oscuro.css          modo oscuro
  partidos.css             partidos
  ficha-partido.css        ficha de partido
js/
  datos/                   club.js (etapas, principios, reglas), banco.js
  utilidades/              utilidades.js, diagramas.js
  sesiones/                borradores.js, chuleta-pdf.js, plantillas-asistencia.js
  nucleo/                  estado.js (estado y guardado), init.js (arranque)
  supabase/                conexion.js, acceso.js, altas.js, propuestas.js, multiclub.js
  admin/                   panel-admin.js
  usuario/                 menu-usuario.js
  partidos/                calendario.js, ficha.js, pdf-fichas.js
  coordinacion/            baja-entrenador.js
  evaluacion/              evaluacion.js
  vistas/                  vistas.js (pantallas), acciones.js (botones y formularios)
  arrancar.js              pone en marcha la aplicación (va siempre el último)
herramientas/juntar.mjs    genera dist/metodix-un-archivo.html
supabase/                  SQL, datos de referencia y funciones del servidor
```

Reglas para no romper nada:

- **El orden importa.** Los scripts se cargan uno detrás de otro, en el orden de `index.html`. Un archivo puede usar funciones de otro dentro de funciones o de eventos, pero el código que se ejecuta al cargar solo puede usar lo que ya se ha cargado antes. Los estilos también van en orden: los de abajo pisan a los de arriba.
- **Cada archivo empieza por `'use strict';`.** Todas las funciones son globales: no repitas nombres entre archivos.
- **Sin `onclick=` en el HTML.** Los botones se gestionan con `addEventListener` (así funciona también la versión en un solo archivo).
- **Archivo nuevo:** añádelo a `index.html` en su sitio. `herramientas/juntar.mjs` lo recoge solo.

### Versión en un solo archivo

Para usar Metodix como antes (todo en un HTML, por ejemplo como artefacto dentro de Claude):

```
node herramientas/juntar.mjs
```

Crea `dist/metodix-un-archivo.html` (esa carpeta no se sube al repositorio). También lo genera GitHub cada vez que cambia `main`: en **Actions → Metodix en un solo archivo**, abre la última ejecución y descárgalo en **Artifacts**.

## Roles

- **Administración de Metodix:** ve todos los clubes, da de alta clubes nuevos y recibe las propuestas de ejercicios de todos los entrenadores. Decide si cada ejercicio va al banco común o solo al club que lo propuso.
- **Coordinación de club:** gestiona su club, da de alta a sus entrenadores y asigna equipos.
- **Entrenadores:** trabajan solo con su equipo y pueden proponer ejercicios.

Los permisos los aplica la base de datos (Row Level Security), no la web. Los códigos de alta de cada club no están en este repositorio.

### Cómo añadir un administrador

Los correos de los administradores no se guardan en este repositorio, porque es público. Se añaden a mano en Supabase:

1. Entra en el proyecto de Metodix en supabase.com.
2. Ve a **Table Editor → admins → Insert → Insert row**.
3. Escribe el correo en el campo `email` (el mismo con el que esa persona entra en Metodix) y pulsa **Save**.

También se puede hacer desde **SQL Editor**, escribiendo el correo solo allí, sin guardarlo en ningún archivo:

```sql
insert into public.admins (email) values ('correo@ejemplo.com') on conflict do nothing;
```

Para quitar a un administrador, borra su fila en esa misma tabla.

Importante: en **Authentication → Sign In / Providers** tiene que estar activado **Confirm email**. Así nadie puede registrarse con el correo de un administrador sin tener acceso a ese correo.

## Programación de cada club

Cada club guarda sus equipos y mesociclos en la base de datos (`config/club`). Si un club no tiene mesociclos propios, usa la configuración general.

## Banco de ejercicios

Está en la tabla `ejercicios` de Supabase: los que no tienen club son el banco común; los que tienen club solo los ve ese club. Las propuestas aprobadas las prepara Claude (formato del banco y diagrama) y quedan «preparadas para publicar» en el panel de administración hasta que se publican.

## Pruebas

Las pruebas son gratuitas y se pasan solas en GitHub en cada propuesta (PR). Para pasarlas en tu ordenador hace falta tener Node.js instalado:

```
npm install                          # solo la primera vez
npx playwright install chromium      # solo la primera vez
npm run lint:css                     # revisa el CSS
npm test                             # pruebas de las pantallas
```

- **Revisión del CSS (stylelint):** busca errores y no deja escribir colores fuera de `css/colores.css`.
- **Pruebas de pantallas (Playwright):** abren la app en móvil y en escritorio con un Supabase simulado (`pruebas/simulacion/`) y comprueban que las pantallas más usadas (entrada, inicio, Coordinación, equipo, sesión, partidos y modo oscuro) se abren, muestran su contenido y no dan errores. No usan capturas.
- En el Supabase simulado solo hay **datos inventados**. Nunca pongas allí nombres, correos ni datos reales.
