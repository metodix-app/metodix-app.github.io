"use strict";

/* ================= PARTIDOS: calendario y valoración de jugadores ================= */
S.partidos = {};
function durPartido(equipo) {
  var nombre = ((equipo && equipo.n) || "").toLowerCase();
  return /cadete|juvenil/.test(nombre)
    ? 90
    : /infantil/.test(nombre)
      ? 80
      : /alev/.test(nombre)
        ? 60
        : 50;
}
function enCampo(equipo) {
  if (!equipo) return 7;
  if (equipo.mod === "sala") return 5;
  return equipo.e === "per" || equipo.e === "ren" ? 11 : 7;
}
function partidosDe(idEquipo) {
  return Object.keys(S.partidos)
    .map(function (clave) {
      return S.partidos[clave];
    })
    .filter(function (partido) {
      return partido.equipo === idEquipo;
    })
    .sort(function (a, b) {
      return (a.fecha + (a.hora || "")).localeCompare(b.fecha + (b.hora || ""));
    });
}
function partidosSemana(idEquipo, inicio) {
  var fin = addDays(inicio, 6);
  return partidosDe(idEquipo).filter(function (partido) {
    return partido.fecha >= inicio && partido.fecha <= fin;
  });
}
function vsTxt(partido) {
  var nombreClub = S.clubName || "Nosotros";
  return partido.local ? nombreClub + " vs " + partido.rival : partido.rival + " vs " + nombreClub;
}
function resTxt(partido) {
  return partido.gf !== "" && partido.gf != null && partido.gc !== "" && partido.gc != null
    ? partido.gf + " - " + partido.gc
    : "";
}
function resPill(partido) {
  var resultado = resTxt(partido);
  if (!resultado) return '<span class="pill">Sin resultado</span>';
  var golesFavor = +partido.gf,
    golesContra = +partido.gc;
  return (
    '<span class="pill ' +
    (golesFavor > golesContra ? "gana" : golesFavor < golesContra ? "pierde" : "empata") +
    '">' +
    (golesFavor > golesContra ? "Victoria" : golesFavor < golesContra ? "Derrota" : "Empate") +
    " " +
    esc(resultado) +
    "</span>"
  );
}
function partidoItem(partido) {
  return (
    '<li><button type="button" class="item" data-pt="abrir" data-id="' +
    esc(partido.id) +
    '"><span class="date partido-d">' +
    fdate(partido.fecha, "day") +
    "<small>" +
    fdate(partido.fecha, "mon") +
    "</small></span>" +
    '<span><span class="iname">' +
    esc(DOW[pdate(partido.fecha).getDay()]) +
    " · Partido · " +
    esc(vsTxt(partido)) +
    "</span>" +
    '<span class="isub">' +
    [
      partido.hora ? partido.hora + " h" : "",
      partido.local ? "En casa" : "Fuera",
      partido.campo,
      partido.jornada ? "Jornada " + partido.jornada : "",
    ]
      .filter(Boolean)
      .map(esc)
      .join(" · ") +
    "</span>" +
    '<span class="tags">' +
    resPill(partido) +
    '</span></span><span aria-hidden="true">›</span></button></li>'
  );
}
function vPartidosEquipo(equipo) {
  if (!SB) return "";
  var partidosDeSemana = partidosSemana(equipo.id, S.week);
  var prox = partidosDe(equipo.id).filter(function (partido) {
    return partido.fecha > addDays(S.week, 6);
  })[0];
  var html = "";
  if (partidosDeSemana.length)
    html +=
      '<div class="section-h"><h2>Partidos de la semana</h2><span>' +
      partidosDeSemana.length +
      '</span></div><ul class="list">' +
      partidosDeSemana.map(partidoItem).join("") +
      "</ul>";
  else if (prox)
    html +=
      '<p class="note">Próximo partido: <b>' +
      esc(fdate(prox.fecha, "short")) +
      "</b> " +
      esc(prox.local ? "contra " + prox.rival + " en casa" : "en el campo de " + prox.rival) +
      ".</p>";
  return html;
}
document.addEventListener("click", async function (e) {
  var b = e.target.closest("[data-pt]");
  if (!b || !SB) return;
  var a = b.dataset.pt;
  if (a === "abrir") {
    go({ name: "partido", id: b.dataset.id });
    return;
  }
});
