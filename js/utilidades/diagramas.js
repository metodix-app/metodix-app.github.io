"use strict";

/* ================= DIAGRAMAS ================= */
var COL = { a: "#0E1B3D", b: "#B3261E", c: "#F2C14E", p: "#111418", e: "#ECEEF2" };
function diag(datos, small) {
  var ancho = datos.w,
    alto = datos.h,
    padm = Math.max(ancho, alto) * 0.05 + 1,
    radio = Math.max(0.55, Math.max(ancho, alto) / 38);
  var vista = [-padm, -padm, ancho + 2 * padm, alto + 2 * padm]
    .map(function (x) {
      return +x.toFixed(2);
    })
    .join(" ");
  var grosor = radio * 0.2,
    partes = [];
  var id = "m" + Math.random().toString(36).slice(2, 7);
  partes.push(
    '<defs><marker id="' +
      id +
      'w" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#fff"/></marker><marker id="' +
      id +
      'g" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#F2C14E"/></marker></defs>',
  );
  partes.push(
    '<rect x="' +
      -padm +
      '" y="' +
      -padm +
      '" width="' +
      (ancho + 2 * padm) +
      '" height="' +
      (alto + 2 * padm) +
      '" fill="#E3E8EC" style="fill:var(--diag-marco,#E3E8EC)"/>',
  );
  partes.push(
    '<rect x="0" y="0" width="' +
      ancho +
      '" height="' +
      alto +
      '" fill="#3E7A4D" stroke="rgba(255,255,255,.85)" stroke-width="' +
      grosor * 0.9 +
      '"/>',
  );
  if (datos.m === "v")
    partes.push(
      '<line x1="' +
        ancho / 2 +
        '" y1="0" x2="' +
        ancho / 2 +
        '" y2="' +
        alto +
        '" stroke="rgba(255,255,255,.7)" stroke-width="' +
        grosor * 0.8 +
        '"/><circle cx="' +
        ancho / 2 +
        '" cy="' +
        alto / 2 +
        '" r="' +
        Math.min(ancho, alto) * 0.12 +
        '" fill="none" stroke="rgba(255,255,255,.7)" stroke-width="' +
        grosor * 0.8 +
        '"/>',
    );
  (datos.z || []).forEach(function (zona) {
    partes.push(
      '<rect x="' +
        zona[0] +
        '" y="' +
        zona[1] +
        '" width="' +
        zona[2] +
        '" height="' +
        zona[3] +
        '" fill="rgba(255,255,255,.07)" stroke="rgba(255,255,255,.75)" stroke-width="' +
        grosor * 0.7 +
        '" stroke-dasharray="' +
        radio * 0.7 +
        " " +
        radio * 0.5 +
        '"/>',
    );
    if (zona[4])
      partes.push(
        '<text x="' +
          (zona[0] + radio * 0.5) +
          '" y="' +
          (zona[1] + radio * 1.3) +
          '" font-size="' +
          radio * 1.05 +
          '" fill="rgba(255,255,255,.85)" font-family="Barlow Condensed, Arial Narrow, sans-serif" font-weight="600">' +
          esc(zona[4]) +
          "</text>",
      );
  });
  (datos.ld || []).forEach(function (l) {
    partes.push(
      '<rect x="' +
        l[0] +
        '" y="' +
        l[1] +
        '" width="' +
        l[2] +
        '" height="' +
        l[3] +
        '" fill="none" stroke="#F2C14E" stroke-width="' +
        grosor * 0.7 +
        '"/>',
    );
    for (var x = l[0] + 0.8; x < l[0] + l[2]; x += 0.8)
      partes.push(
        '<line x1="' +
          x.toFixed(2) +
          '" y1="' +
          l[1] +
          '" x2="' +
          x.toFixed(2) +
          '" y2="' +
          (l[1] + l[3]) +
          '" stroke="#F2C14E" stroke-width="' +
          grosor * 0.5 +
          '"/>',
      );
  });
  (datos.ar || []).forEach(function (a) {
    partes.push(
      '<circle cx="' +
        a[0] +
        '" cy="' +
        a[1] +
        '" r="' +
        radio * 0.75 +
        '" fill="none" stroke="#F2C14E" stroke-width="' +
        grosor * 0.8 +
        '"/>',
    );
  });
  (datos.g || []).forEach(function (grupo) {
    var dep = grupo[4] ? radio * 0.7 : radio * 1.1,
      x,
      y,
      gw,
      gh;
    if (grupo[3] === "h") {
      gw = grupo[2];
      gh = dep;
      x = grupo[0] - gw / 2;
      y = grupo[1] === 0 ? -gh : grupo[1];
      if (grupo[1] > 0 && grupo[1] < alto) y = grupo[1] - gh / 2;
    } else {
      gw = dep;
      gh = grupo[2];
      y = grupo[1] - gh / 2;
      x = grupo[0] === 0 ? -gw : grupo[0];
      if (grupo[0] > 0 && grupo[0] < ancho) x = grupo[0] - gw / 2;
    }
    partes.push(
      '<rect x="' +
        x.toFixed(2) +
        '" y="' +
        y.toFixed(2) +
        '" width="' +
        gw.toFixed(2) +
        '" height="' +
        gh.toFixed(2) +
        '" fill="rgba(255,255,255,.25)" stroke="#fff" stroke-width="' +
        grosor * 0.9 +
        '"/>',
    );
  });
  (datos.k || []).forEach(function (k) {
    var s = radio * 0.55;
    partes.push(
      '<path d="M' +
        k[0] +
        " " +
        (k[1] - s) +
        "L" +
        (k[0] + s * 0.9) +
        " " +
        (k[1] + s * 0.6) +
        "L" +
        (k[0] - s * 0.9) +
        " " +
        (k[1] + s * 0.6) +
        'Z" fill="#F28C28" stroke="#fff" stroke-width="' +
        grosor * 0.3 +
        '"/>',
    );
  });
  (datos.f || []).forEach(function (flecha) {
    var x1 = flecha[1],
      y1 = flecha[2],
      x2 = flecha[3],
      y2 = flecha[4];
    if (flecha[0] === "c") {
      var dx = x2 - x1,
        dy = y2 - y1,
        longitud = Math.sqrt(dx * dx + dy * dy),
        numTramos = Math.max(3, Math.round(longitud / (radio * 1.3))),
        ux = dx / longitud,
        uy = dy / longitud,
        px = -uy,
        py = ux,
        puntos = [x1 + " " + y1];
      for (var i = 1; i < numTramos; i++) {
        var t = i / numTramos,
          a = (i % 2 ? 1 : -1) * radio * 0.45;
        puntos.push((x1 + dx * t + px * a).toFixed(2) + " " + (y1 + dy * t + py * a).toFixed(2));
      }
      puntos.push(x2 + " " + y2);
      partes.push(
        '<polyline points="' +
          puntos.join(" ") +
          '" fill="none" stroke="#F2C14E" stroke-width="' +
          grosor +
          '" stroke-linejoin="round" marker-end="url(#' +
          id +
          'g)"/>',
      );
    } else {
      partes.push(
        '<line x1="' +
          x1 +
          '" y1="' +
          y1 +
          '" x2="' +
          x2 +
          '" y2="' +
          y2 +
          '" stroke="#fff" stroke-width="' +
          grosor +
          '"' +
          (flecha[0] === "m"
            ? ' stroke-dasharray="' + radio * 0.6 + " " + radio * 0.45 + '"'
            : "") +
          ' marker-end="url(#' +
          id +
          'w)"/>',
      );
    }
  });
  (datos.p || []).forEach(function (pieza) {
    var t = pieza[0],
      x = pieza[1],
      y = pieza[2],
      l = pieza[3] || "",
      fill = COL[t];
    var stroke = t === "p" ? "#F2C14E" : t === "c" || t === "e" ? "#0E1B3D" : "#fff";
    partes.push(
      '<circle cx="' +
        x +
        '" cy="' +
        y +
        '" r="' +
        radio +
        '" fill="' +
        fill +
        '" stroke="' +
        stroke +
        '" stroke-width="' +
        grosor * 0.8 +
        '"/>',
    );
    if (l)
      partes.push(
        '<text x="' +
          x +
          '" y="' +
          (y + radio * 0.42) +
          '" text-anchor="middle" font-size="' +
          radio * 1.15 +
          '" font-weight="700" font-family="Barlow Condensed, Arial Narrow, sans-serif" fill="' +
          (t === "c" || t === "e" ? "#0E1B3D" : "#fff") +
          '">' +
          esc(l) +
          "</text>",
      );
    if (pieza[4])
      partes.push(
        '<circle cx="' +
          (x + radio * 0.95) +
          '" cy="' +
          (y + radio * 0.85) +
          '" r="' +
          radio * 0.45 +
          '" fill="#fff" stroke="#111" stroke-width="' +
          grosor * 0.4 +
          '"/>',
      );
  });
  var used = {};
  (datos.p || []).forEach(function (pieza) {
    used[pieza[0]] = 1;
    if (pieza[4]) used.bal = 1;
  });
  (datos.f || []).forEach(function (flecha) {
    used["f" + flecha[0]] = 1;
  });
  if ((datos.k || []).length) used.k = 1;
  var leyenda = leyendaItems(used);
  return (
    '<div class="diag"><svg viewBox="' +
    vista +
    '" role="img" aria-label="Diagrama del ejercicio, espacio de ' +
    ancho +
    " por " +
    alto +
    ' metros">' +
    partes.join("") +
    "</svg>" +
    (small
      ? ""
      : '<div class="legend">' +
        leyenda +
        '<span class="med">' +
        ancho +
        " × " +
        alto +
        " m</span></div>") +
    "</div>"
  );
}

var LG_SVG = {
  fp: '<svg viewBox="0 0 26 10" width="26" height="10"><line x1="1" y1="5" x2="20" y2="5" stroke="#fff" stroke-width="1.8"/><path d="M19 1.5L25 5L19 8.5z" fill="#fff"/></svg>',
  fm: '<svg viewBox="0 0 26 10" width="26" height="10"><line x1="1" y1="5" x2="20" y2="5" stroke="#fff" stroke-width="1.8" stroke-dasharray="3 2.5"/><path d="M19 1.5L25 5L19 8.5z" fill="#fff"/></svg>',
  fc: '<svg viewBox="0 0 26 10" width="26" height="10"><polyline points="1,5 4,2 7,8 10,2 13,8 16,2 19,5" fill="none" stroke="#F2C14E" stroke-width="1.6" stroke-linejoin="round"/><path d="M19 1.5L25 5L19 8.5z" fill="#F2C14E"/></svg>',
  k: '<svg class="s" viewBox="0 0 12 12" width="12" height="12"><path d="M6 1L11 10H1z" fill="#F28C28" stroke="#fff" stroke-width=".6"/></svg>',
  bal: '<svg class="s" viewBox="0 0 12 12" width="12" height="12"><circle cx="6" cy="6" r="4" fill="#fff" stroke="#111" stroke-width="1"/></svg>',
};
function leyendaItems(used) {
  var todos = !used;
  used = used || {};
  function item(icono, texto) {
    return '<span><em class="ic">' + icono + "</em>" + texto + "</span>";
  }
  function punto(color, extra) {
    return '<i style="background:' + color + (extra || "") + '"></i>';
  }
  var lineas = [
      item(LG_SVG.fp, "Pase"),
      item(LG_SVG.fm, "Movimiento sin balón"),
      item(LG_SVG.fc, "Conducción"),
    ],
    otros = [];
  if (todos || used.a)
    otros.push(
      item(punto(COL.a, ";border:1.5px solid #fff"), used.b || todos ? "Equipo" : "Jugador"),
    );
  if (todos || used.b) otros.push(item(punto(COL.b), "Rival"));
  if (todos || used.c) otros.push(item(punto(COL.c), "Comodín"));
  if (todos || used.p) otros.push(item(punto(COL.p, ";border:1.5px solid #F2C14E"), "Portero"));
  if (used.e) otros.push(item(punto(COL.e), "Entrenador"));
  if (todos || used.k) otros.push(item(LG_SVG.k, "Cono, pica o maniquí"));
  if (todos || used.bal) otros.push(item(LG_SVG.bal, "Balón"));
  return (
    '<div class="lg-c">' +
    lineas.join("") +
    '</div><div class="lg-c lg-o">' +
    otros.join("") +
    "</div>"
  );
}
function leyenda() {
  return (
    '<div class="legend legend-bank" aria-label="Leyenda de los diagramas">' +
    leyendaItems(null) +
    "</div>"
  );
}
