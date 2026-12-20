"use strict";

/* ================= BAJA DE UN ENTRENADOR =================
   Coordinación elige «Baja con 30 días» o «Baja definitiva». Lo hace la base de datos (dar_baja_entrenador):
   aquí solo se pide y se enseña. Las fichas se quedan en el club, sin los apuntes privados. */
S.bajas = [];
S.miBaja = null;
async function cargaBajas() {
  if (!SB || !CUENTA || !ME.owner) return;
  try {
    var respuesta = await SB.rpc("bajas_club", { c: CUENTA.club_id });
    if (!respuesta.error) S.bajas = respuesta.data || [];
  } catch (e) {}
  if (S.ready) softRender();
}
async function miraMiBaja() {
  if (!SB || !CUENTA) return;
  try {
    var respuesta = await SB.rpc("mi_baja", { c: CUENTA.club_id });
    if (!respuesta.error && typeof respuesta.data === "string" && respuesta.data) {
      S.miBaja = respuesta.data;
      S.readOnly = true;
      if (S.ready) render();
    }
  } catch (e) {}
}
function fechaLarga(marcaTiempo) {
  var fecha = new Date(marcaTiempo);
  return isNaN(fecha)
    ? ""
    : fecha.toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric" });
}
function vBajasCoord() {
  if (!S.bajas.length) return "";
  return (
    '<div class="card" style="margin-top:10px"><b style="font:700 19px/1.1 var(--display)">De baja (30 días)</b><p class="note" style="margin-top:4px">Solo pueden consultar y descargar sus fichas y apuntes. Se borran solos en la fecha indicada.</p><ul class="fp-lista">' +
    S.bajas
      .map(function (baja) {
        return (
          "<li><b>" +
          esc(baja.nombre || "Entrenador") +
          "</b> · se borra el " +
          esc(fechaLarga(baja.hasta)) +
          "</li>"
        );
      })
      .join("") +
    "</ul></div>"
  );
}
/* Pantalla 4 */
function vDarBaja() {
  var usuario = S.view.u,
    nombre = who(usuario),
    modo = S.view.modo || "30dias";
  var html =
    '<div class="subbar"><div class="inner"><button type="button" data-act="home">‹ Volver</button><span class="sbt">Coordinación · Entrenadores</span></div></div><main class="inner" style="max-width:640px">';
  html +=
    '<div class="card fp-sec bj"><h2 class="fp-h3" style="font-size:26px">Dar de baja a ' +
    esc(nombre) +
    '</h2><p class="note">Elige cómo quieres hacerlo.</p>' +
    '<div class="bj-ops" role="radiogroup" aria-label="Tipo de baja">' +
    '<button type="button" class="bj-op" role="radio" aria-checked="' +
    (modo === "30dias") +
    '" data-bj="modo" data-v="30dias"><b>Baja con 30 días</b><span>Le llega un correo. Durante 30 días puede entrar solo para consultar y descargar en PDF sus fichas y sus apuntes privados. Pasado ese plazo, se borran su cuenta y sus apuntes.</span></button>' +
    '<button type="button" class="bj-op" role="radio" aria-checked="' +
    (modo === "definitiva") +
    '" data-bj="modo" data-v="definitiva"><b>Baja definitiva</b><span>Se borran hoy su cuenta y sus apuntes privados. Pierde el acceso al momento y no puede descargar nada.</span></button></div>' +
    '<p class="banner">En los dos casos, las <b>fichas de partido se quedan en el club</b> (todo menos los apuntes privados). Si también está en otro club de Metodix, allí no se toca nada.</p>' +
    '<div class="row" style="justify-content:flex-end;margin-top:14px"><button type="button" class="btn ghost" data-act="home">Cancelar</button>' +
    '<button type="button" class="btn' +
    (modo === "definitiva" ? " danger" : "") +
    '" data-bj="confirmar">' +
    (modo === "definitiva"
      ? S.view.seguro
        ? "Pulsa otra vez: se borra ya"
        : "Dar de baja definitiva"
      : "Dar de baja con 30 días") +
    "</button></div></div>";
  return html + "</main>";
}
/* Lo que ve el entrenador durante sus 30 días */
function misFichas() {
  return Object.keys(S.fichas)
    .map(function (clave) {
      return S.fichas[clave];
    })
    .filter(function (ficha) {
      return ficha.autor === ME.uid;
    })
    .sort(function (a, b) {
      return (b.fecha || "").localeCompare(a.fecha || "");
    });
}
function vMiBaja() {
  var fichas = misFichas(),
    sueltos = Object.keys(S.apuntes).filter(function (clave) {
      return S.apuntes[clave] && !S.fichas[clave];
    });
  var html =
    '<main class="inner" style="max-width:720px"><div class="card fp-sec" style="border-top:6px solid var(--gold)"><h2 class="fp-h3" style="font-size:26px">Tu acceso a ' +
    esc(S.clubName || "este club") +
    " está de baja</h2>" +
    "<p>Hasta el <b>" +
    esc(fechaLarga(S.miBaja)) +
    "</b> puedes consultar y descargar en PDF tus fichas de partido y tus apuntes privados. No se puede editar nada.</p>" +
    '<p class="note">Ese día se borrarán tus apuntes privados y tu acceso a este club. Las fichas de partido se quedan en el club, sin tus apuntes.</p>' +
    (fichas.length || sueltos.length
      ? '<button type="button" class="btn" data-bj="pdfTodo">Descargar todo en PDF</button>'
      : "") +
    "</div>";
  html += '<div class="section-h"><h2>Mis fichas</h2><span>' + fichas.length + "</span></div>";
  html += fichas.length
    ? '<ul class="list">' +
      fichas
        .map(function (ficha) {
          var partido = partidoDe(ficha.partido_id) || {};
          return (
            '<li><div class="item" style="cursor:default"><span class="date partido-d">' +
            fdate(partido.fecha || ficha.fecha, "day") +
            "<small>" +
            fdate(partido.fecha || ficha.fecha, "mon") +
            '</small></span><span><span class="iname">' +
            esc(vsTxt(partido)) +
            '</span><span class="isub">' +
            (S.apuntes[ficha.partido_id] ? "Con tus apuntes privados" : "Sin apuntes") +
            "</span>" +
            '<span class="row" style="margin-top:6px"><button type="button" class="btn small ghost" data-pt="abrir" data-id="' +
            esc(ficha.partido_id) +
            '">Ver</button><button type="button" class="btn small" data-bj="pdf" data-id="' +
            esc(ficha.partido_id) +
            '">PDF</button></span></span></div></li>'
          );
        })
        .join("") +
      "</ul>"
    : '<p class="note">No tienes fichas de partido en este club.</p>';
  return html + "</main>";
}
