"use strict";

/* ================= PLANTILLAS, ASISTENCIA Y GRUPOS ================= */
var ROSTER =
  {}; /* las plantillas viven en la base de datos (solo coordinación y el entrenador de cada equipo) */
function plantilla(idEquipo) {
  var plantillas = S.plant && S.plant[idEquipo];
  return Array.isArray(plantillas) ? plantillas : [];
}
function asistentes(sesion) {
  var asistencia = sesion.asis || {};
  return plantilla(sesion.equipo)
    .filter(function (jugador) {
      return !asistencia[jugador.id];
    })
    .concat(sesion.extra || []);
}
function rng(seed) {
  var a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    var t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function shuffle(lista, seed) {
  var aleatorio = rng(seed),
    copia = lista.slice();
  for (var i = copia.length - 1; i > 0; i--) {
    var j = Math.floor(aleatorio() * (i + 1));
    var temporal = copia[i];
    copia[i] = copia[j];
    copia[j] = temporal;
  }
  return copia;
}
function split(total, partes) {
  var resultado = [],
    base = Math.floor(total / partes),
    resto = total % partes;
  for (var i = 0; i < partes; i++) resultado.push(base + (i < resto ? 1 : 0));
  return resultado;
}
function orgTexto(ejercicio) {
  var org = { mode: "grupos", k: 0, m: 0, rng: 0, gk: 0, com: 0, n0: 0, ok: true };
  var texto = (ejercicio.org || "")
      .toLowerCase()
      .replace(/^un\b/, "1")
      .replace(/^dos\b/, "2")
      .replace(/^tres\b/, "3"),
    coincidencia;
  if (/pareja/.test(texto)) org.m = 2;
  else if (/tr[ií]os/.test(texto)) org.m = 3;
  else if (/perfil/.test(texto)) {
    org.mode = "filas";
    org.k = 2;
  } else if ((coincidencia = texto.match(/(\d+) equipos?(?: de (\d+))?/))) {
    org.mode = "equipos";
    org.k = +coincidencia[1];
    org.m = +coincidencia[2] || 0;
  } else if ((coincidencia = texto.match(/(\d+) grupos? de (\d+)/))) {
    org.k = +coincidencia[1];
    org.m = +coincidencia[2];
  } else if ((coincidencia = texto.match(/grupos de (\d+)(?:-(\d+))?/))) {
    org.m = +coincidencia[1];
    org.rng = +coincidencia[2] || 0;
  } else if ((coincidencia = texto.match(/(\d+) grupos?/))) {
    org.k = +coincidencia[1];
  } else if ((coincidencia = texto.match(/equipos de (\d+)/))) {
    org.mode = "equipos";
    org.k = 2;
    org.m = +coincidencia[1];
  } else if (/puestos/.test(texto)) org.mode = "todos";
  else org.ok = false;
  if (org.mode === "equipos" && org.k < 2) org.mode = "grupos";
  return org;
}
function tareaOrg(ejercicio) {
  var org = { mode: "grupos", k: 0, m: 0, rng: 0, gk: 0, com: 0, n0: 0 };
  if (!ejercicio) return org;
  if (ejercicio.s === "cal") {
    org.mode = "todos";
    return org;
  }
  var orgDelTexto = orgTexto(ejercicio);
  if (ejercicio.d && ejercicio.d.p) {
    var conteoInicial = { a: 0, b: 0, c: 0, p: 0 };
    ejercicio.d.p.forEach(function (pieza) {
      if (conteoInicial[pieza[0]] != null) conteoInicial[pieza[0]]++;
    });
    if (
      orgDelTexto.ok &&
      !(conteoInicial.a && conteoInicial.b && orgDelTexto.mode === "equipos" && orgDelTexto.k === 2)
    ) {
      orgDelTexto.gk = conteoInicial.p;
      orgDelTexto.n0 = conteoInicial.a + conteoInicial.b + conteoInicial.c;
      return orgDelTexto;
    }
    var conteo = { a: 0, b: 0, c: 0, p: 0 };
    ejercicio.d.p.forEach(function (pieza) {
      if (conteo[pieza[0]] != null) conteo[pieza[0]]++;
    });
    org.gk = conteo.p;
    org.n0 = conteo.a + conteo.b + conteo.c;
    if (conteo.a && conteo.b) {
      org.mode = "equipos";
      org.k = 2;
      org.com = conteo.c;
      org.m = Math.max(conteo.a, conteo.b);
    } else if (ejercicio.s === "act") {
      org.mode = "todos";
    } else org.m = org.n0;
    return org;
  }
  var texto = (ejercicio.org || "")
      .toLowerCase()
      .replace(/^un\b/, "1")
      .replace(/^dos\b/, "2"),
    coincidencia;
  if (/pareja/.test(texto)) org.m = 2;
  else if (/tr[ií]os/.test(texto)) org.m = 3;
  else if (/perfil/.test(texto)) {
    org.mode = "filas";
    org.k = 2;
  } else if ((coincidencia = texto.match(/(\d+) equipos?(?: de (\d+))?/))) {
    org.mode = "equipos";
    org.k = +coincidencia[1];
    org.m = +coincidencia[2] || 0;
  } else if ((coincidencia = texto.match(/(\d+) grupos? de (\d+)/))) {
    org.k = +coincidencia[1];
    org.m = +coincidencia[2];
  } else if ((coincidencia = texto.match(/grupos de (\d+)(?:-(\d+))?/))) {
    org.m = +coincidencia[1];
    org.rng = +coincidencia[2] || 0;
  } else if ((coincidencia = texto.match(/(\d+) grupos?/))) {
    org.k = +coincidencia[1];
  } else if ((coincidencia = texto.match(/equipos de (\d+)/))) {
    org.mode = "equipos";
    org.k = 2;
    org.m = +coincidencia[1];
  } else if (/puestos/.test(texto)) org.mode = "todos";
  if (org.mode === "equipos" && org.k < 2) org.mode = "grupos";
  org.gk =
    ejercicio.s === "par"
      ? 2
      : hasGoal(ejercicio)
        ? /doble área|portero/i.test(ejercicio.n)
          ? 2
          : 1
        : 0;
  return org;
}
function reparto(total, org) {
  if (total <= 0) return { sizes: [], labels: [], com: 0 };
  if (org.mode === "todos") return { sizes: [total], labels: ["Todo el grupo"], com: 0 };
  if (org.mode === "filas") {
    var mitades = split(total, 2);
    return { sizes: mitades, labels: ["Fila 1", "Fila 2"], com: 0 };
  }
  if (org.mode === "equipos") {
    var numGrupos = org.k || 2,
      comodines = Math.min(org.com || 0, Math.max(0, total - 2 * numGrupos)),
      porGrupo = Math.floor((total - comodines) / numGrupos);
    if (porGrupo < 1) {
      porGrupo = Math.floor(total / numGrupos);
      comodines = 0;
    }
    comodines = total - porGrupo * numGrupos;
    while (comodines > Math.max(org.com || 0, 1) + 1 && comodines >= numGrupos) {
      porGrupo++;
      comodines -= numGrupos;
    }
    var letras = "ABCDEFG".split("");
    var tamanos = [],
      etiquetas = [];
    for (var i = 0; i < numGrupos; i++) {
      tamanos.push(porGrupo);
      etiquetas.push("Equipo " + letras[i]);
    }
    if (comodines) {
      tamanos.push(comodines);
      etiquetas.push(comodines === 1 ? "Comodín" : "Comodines");
    }
    return { sizes: tamanos, labels: etiquetas, com: comodines, per: porGrupo, k: numGrupos };
  }
  var gruposPedidos = org.k,
    tamanoGrupo = org.rng ? Math.round((org.m + org.rng) / 2) : org.m;
  if (
    tamanoGrupo &&
    (!gruposPedidos ||
      total < gruposPedidos * tamanoGrupo * 0.75 ||
      total > gruposPedidos * tamanoGrupo * 1.3)
  )
    gruposPedidos = Math.max(1, Math.round(total / tamanoGrupo));
  if (!gruposPedidos) gruposPedidos = 1;
  if (tamanoGrupo === 2 && total % 2 && gruposPedidos * 2 > total)
    gruposPedidos = Math.floor(total / 2) || 1;
  var division = split(total, gruposPedidos);
  return {
    sizes: division,
    labels: division.map(function (_, i) {
      return gruposPedidos === 1
        ? "Grupo"
        : (tamanoGrupo === 2 ? "Pareja " : tamanoGrupo === 3 ? "Trío " : "Grupo ") + (i + 1);
    }),
    com: 0,
  };
}
function round5(valor) {
  return Math.max(5, Math.round(valor / 5) * 5);
}
function planTarea(sesion, tarea) {
  var ejercicio = BYID[tarea.bid];
  if (!ejercicio || ejercicio.s === "cal" || tarea.slot === "cal") return null;
  var org = tareaOrg(ejercicio),
    pres = asistentes(sesion),
    porterosPresentes = pres.filter(function (jugador) {
      return jugador.pt;
    }),
    campo = pres.filter(function (jugador) {
      return !jugador.pt;
    });
  var notas = [],
    porteros = [];
  if (org.gk) {
    porteros = porterosPresentes.slice(0, org.gk);
    if (porterosPresentes.length > org.gk)
      notas.push(
        "Porteros: " +
          org.gk +
          " en portería y " +
          (porterosPresentes.length - org.gk) +
          " más; se turnan en cada serie.",
      );
    else if (porterosPresentes.length < org.gk)
      notas.push(
        porterosPresentes.length
          ? "Solo hay " +
              porterosPresentes.length +
              " portero: la otra portería pasa a miniportería."
          : "Sin porteros hoy: se juega con miniporterías.",
      );
  } else if (porterosPresentes.length && org.mode !== "todos") {
    campo = campo.concat(porterosPresentes);
    notas.push("Sin portería en este ejercicio: los porteros entran en los grupos.");
  } else if (porterosPresentes.length) campo = campo.concat(porterosPresentes);
  var numCampo = campo.length,
    distribucion = reparto(numCampo, org);
  var prev =
    org.mode === "equipos"
      ? org.m
        ? org.k +
          " equipos de " +
          org.m +
          (org.com ? " + " + org.com + " comodín" + (org.com > 1 ? "es" : "") : "")
        : org.k + " equipos"
      : org.k && org.m
        ? org.k + " grupos de " + org.m
        : org.m
          ? "grupos de " + org.m + (org.rng ? "-" + org.rng : "")
          : org.k
            ? org.k + " grupo" + (org.k > 1 ? "s" : "")
            : "";
  var hoy = "";
  if (org.mode === "equipos" && distribucion.k)
    hoy =
      distribucion.k +
      " equipos de " +
      distribucion.per +
      (distribucion.com
        ? " + " + distribucion.com + " comodín" + (distribucion.com > 1 ? "es" : "")
        : "");
  else if (org.mode === "todos") hoy = "todo el grupo junto (" + numCampo + ")";
  else
    hoy =
      distribucion.sizes.length +
      " " +
      (distribucion.sizes.length === 1 ? "grupo" : "grupos") +
      " (" +
      distribucion.sizes.join(", ") +
      ")";
  if (org.mode === "equipos" && ejercicio.d && org.n0 && distribucion.k === 2) {
    var used = distribucion.per * 2 + distribucion.com,
      factor = Math.sqrt(used / org.n0);
    if (Math.abs(factor - 1) >= 0.1) {
      notas.push(
        "Espacio ajustado a " +
          round5(ejercicio.d.w * factor) +
          " × " +
          round5(ejercicio.d.h * factor) +
          " m (previsto " +
          ejercicio.d.w +
          " × " +
          ejercicio.d.h +
          " m) para mantener el espacio por jugador.",
      );
    }
  } else if (org.mode === "equipos" && org.m && distribucion.per && distribucion.per < org.m) {
    notas.push("Hay menos jugadores por equipo de lo previsto: reduce el espacio en proporción.");
  }
  var mezclados = shuffle(campo, hash(sesion.id + tarea.k) + (tarea.mix || 0) * 7919),
    grupos = [],
    p = 0;
  distribucion.sizes.forEach(function (tamano, i) {
    grupos.push([distribucion.labels[i], mezclados.slice(p, p + tamano)]);
    p += tamano;
  });
  if (porteros.length) grupos.push(["Porteros", porteros.concat(porterosPresentes.slice(org.gk))]);
  return {
    N: numCampo,
    G: porterosPresentes.length,
    prev: prev,
    hoy: hoy,
    notas: notas,
    grupos: grupos,
  };
}
function nombreCorto(jugador) {
  var partes = (jugador.n || "").trim().split(/\s+/);
  return (
    (jugador.d ? jugador.d + " · " : "") +
    partes[0] +
    (partes[1] ? " " + partes[1][0] + "." : "") +
    (jugador.pt ? " (P)" : "")
  );
}
function espDe(tarea) {
  return tarea.esp || (BYID[tarea.bid] || {}).esp || "";
}
function lineas(texto) {
  return esc(texto || "").replace(/\n/g, "<br>");
}
function jugHtml(sesion, tarea, editable) {
  var html = planHtml(sesion, tarea, editable);
  return html ? '<div class="jug"><b>Jugadores</b>' + html + "</div>" : "";
}
function planHtml(sesion, tarea, editable) {
  var plan = planTarea(sesion, tarea);
  if (!plan) return "";
  if (!plantilla(sesion.equipo).length && !(sesion.extra || []).length)
    return '<p class="note" style="margin:0">Añade la plantilla del equipo para que la plataforma reparta los grupos.</p>';
  var html =
    '<div class="plan"><b>Hoy, con la asistencia</b><p style="margin:2px 0 6px">' +
    plan.N +
    " jugadores" +
    (plan.G ? " · " + plan.G + " portero" + (plan.G > 1 ? "s" : "") : "") +
    ": <strong>" +
    esc(plan.hoy) +
    "</strong>" +
    (plan.prev ? ' <span class="note">(previsto: ' + esc(plan.prev) + ")</span>" : "") +
    "</p>";
  plan.notas.forEach(function (nota) {
    html += '<p class="note" style="margin:0 0 4px">' + esc(nota) + "</p>";
  });
  html +=
    '<details><summary>Ver grupos con nombres</summary><div class="grps">' +
    plan.grupos
      .map(function (grupo) {
        return (
          '<div class="grp"><b>' +
          esc(grupo[0]) +
          " (" +
          grupo[1].length +
          ")</b><span>" +
          grupo[1]
            .map(function (jugador) {
              return esc(nombreCorto(jugador));
            })
            .join("<br>") +
          "</span></div>"
        );
      })
      .join("") +
    "</div>" +
    (editable
      ? '<button type="button" class="btn ghost small" data-act="mix" data-k="' +
        tarea.k +
        '">Rehacer grupos</button>'
      : "") +
    "</details></div>";
  return html;
}
var AS_TXT = { "": "Presente", f: "Falta", j: "Falta" };
function asisHtml(sesion, editable) {
  var jugadores = plantilla(sesion.equipo),
    asistencia = sesion.asis || {},
    extras = sesion.extra || [];
  var pres = asistentes(sesion),
    faltas = Object.keys(asistencia).filter(function (clave) {
      return (
        asistencia[clave] &&
        jugadores.some(function (jugador) {
          return jugador.id === clave;
        })
      );
    }).length;
  var numPorteros = pres.filter(function (jugador) {
    return jugador.pt;
  }).length;
  var html =
    '<details class="card asis"' +
    (sesion.fecha >= today() || !Object.keys(asistencia).length ? " open" : "") +
    '><summary><b style="font:600 14px/1 var(--display);text-transform:uppercase;letter-spacing:.05em;color:var(--muted)">Asistencia</b> <span class="asum">' +
    (pres.length - numPorteros) +
    " de campo · " +
    numPorteros +
    " portero" +
    (numPorteros === 1 ? "" : "s") +
    (faltas ? " · " + faltas + " ausencia" + (faltas > 1 ? "s" : "") : "") +
    "</span></summary>";
  if (!jugadores.length)
    html +=
      '<p class="note">Este equipo no tiene plantilla todavía. Añádela desde la pantalla del equipo.</p>';
  else {
    html +=
      '<p class="note" style="margin:6px 0 8px">Todos salen como «Asiste». Si alguien no viene, cámbialo a «Ausente» en su desplegable: los ejercicios y los grupos se ajustan solos.</p><div class="asgrid">';
    html += jugadores
      .map(function (jugador) {
        var marca = asistencia[jugador.id] ? "f" : "";
        return (
          '<label class="asb ' +
          (marca ? "f" : "ok") +
          '"><span>' +
          esc(nombreCorto(jugador)) +
          '</span><select data-asis="' +
          esc(jugador.id) +
          '"' +
          (editable ? "" : " disabled") +
          ' aria-label="Asistencia de ' +
          esc(jugador.n) +
          '"><option value=""' +
          (marca ? "" : " selected") +
          '>Asiste</option><option value="f"' +
          (marca ? " selected" : "") +
          ">Ausente</option></select></label>"
        );
      })
      .join("");
    html += "</div>";
    if (editable && faltas)
      html +=
        '<button type="button" class="btn ghost small" data-act="asisAll" style="margin-top:8px">Marcar a todos como que asisten</button>';
  }
  if (extras.length)
    html +=
      '<p style="margin:10px 0 4px"><b>De otro equipo hoy</b></p><div class="asgrid">' +
      extras
        .map(function (jugador) {
          return (
            '<button type="button" class="asb ok" data-act="rmExtra" data-j="' +
            esc(jugador.id) +
            '"' +
            (editable ? "" : " disabled") +
            "><span>" +
            esc(nombreCorto(jugador)) +
            "</span><small>Quitar</small></button>"
          );
        })
        .join("") +
      "</div>";
  if (editable)
    html +=
      '<div class="row" style="margin-top:10px;align-items:end"><div class="field" style="flex:1;min-width:160px"><label for="exn">Añadir jugador de otro equipo</label><input id="exn" placeholder="Nombre"></div><label class="ck"><input type="checkbox" id="exp"> Portero</label><button type="button" class="btn ghost small" data-act="addExtra">Añadir</button></div>';
  return html + "</details>";
}
function rosterHtml(equipo) {
  var jugadores = plantilla(equipo.id),
    editable = !S.readOnly;
  var html =
    '<details class="card" style="margin-top:14px"' +
    keepD("pl-" + equipo.id) +
    '><summary><b style="font:600 18px/1 var(--display)">Plantilla · ' +
    jugadores.length +
    ' jugadores</b> <span class="note">(' +
    jugadores.filter(function (jugador) {
      return jugador.pt;
    }).length +
    " porteros)</span></summary>";
  html +=
    '<ul class="rl">' +
    jugadores
      .map(function (jugador) {
        return (
          "<li><span>" +
          esc((jugador.d ? jugador.d + " · " : "") + jugador.n) +
          (jugador.pt ? ' <span class="pill">Portero</span>' : "") +
          "</span>" +
          (editable
            ? '<span><button type="button" class="btn ghost small" data-act="rGk" data-t="' +
              equipo.id +
              '" data-j="' +
              esc(jugador.id) +
              '">' +
              (jugador.pt ? "Quitar portero" : "Portero") +
              '</button> <button type="button" class="btn danger small" data-act="rDel" data-t="' +
              equipo.id +
              '" data-j="' +
              esc(jugador.id) +
              '">Quitar</button></span>'
            : "") +
          "</li>"
        );
      })
      .join("") +
    "</ul>";
  if (editable)
    html +=
      '<div class="row" style="align-items:end"><div class="field" style="width:80px"><label for="rd">Dorsal</label><input id="rd" inputmode="numeric"></div><div class="field" style="flex:1;min-width:160px"><label for="rn">Nombre y apellidos</label><input id="rn"></div><label class="ck"><input type="checkbox" id="rp"> Portero</label><button type="button" class="btn ghost small" data-act="rAdd" data-t="' +
      equipo.id +
      '">Añadir</button></div>';
  return html + pasteHtml(equipo) + "</details>";
}
async function saveRoster() {
  var idEquipo = S.rTid;
  if (!idEquipo) return;
  if (!S.db) {
    saveLocal();
    return;
  }
  var entrada = { l: JSON.parse(JSON.stringify(plantilla(idEquipo))), t: Date.now() };
  try {
    if (ME.owner) {
      S.pMaster[idEquipo] = entrada;
      await S.db.doc("privado/plantillas").set(JSON.parse(JSON.stringify(S.pMaster)));
      var entrenadores = coachesOf(idEquipo);
      for (var i = 0; i < entrenadores.length; i++) {
        (S.pCoach[entrenadores[i]] = S.pCoach[entrenadores[i]] || {})[idEquipo] = entrada;
        await S.db.doc("cuentas/" + entrenadores[i] + "/plantillas/" + idEquipo).set(entrada);
      }
    } else {
      (S.pCoach[ME.uid] = S.pCoach[ME.uid] || {})[idEquipo] = entrada;
      await S.db.doc("cuentas/" + ME.uid + "/plantillas/" + idEquipo).set(entrada);
    }
  } catch (err) {
    toast("No se ha podido guardar la plantilla.");
  }
}
function editRoster(idEquipo, cambio) {
  S.plant = S.plant || {};
  S.rTid = idEquipo;
  var lista = plantilla(idEquipo).map(function (jugador) {
    return Object.assign({}, jugador);
  });
  S.plant[idEquipo] = cambio(lista) || lista;
}
function recomputePlant() {
  var resultado = {};
  TEAMS.forEach(function (equipo) {
    var best = S.pMaster[equipo.id] || null;
    Object.keys(S.pCoach).forEach(function (usuario) {
      var plantillaEntrenador = S.pCoach[usuario] && S.pCoach[usuario][equipo.id];
      if (
        plantillaEntrenador &&
        Array.isArray(plantillaEntrenador.l) &&
        (!best || (plantillaEntrenador.t || 0) > (best.t || 0))
      )
        best = plantillaEntrenador;
    });
    if (best && Array.isArray(best.l)) resultado[equipo.id] = best.l;
  });
  S.plant = resultado;
}
