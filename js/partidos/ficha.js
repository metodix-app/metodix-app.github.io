"use strict";

/* ================= FICHA DE PARTIDO =================
   La ficha vive en la tabla fichas_partido (la escriben los entrenadores del equipo; coordinación solo la lee)
   y los apuntes privados en apuntes_privados (solo los lee quien los escribió). Lo comprueba la base de datos. */
S.fichas = {};
S.apuntes = {};
S.fichasOk = false;
S.fichasErr = "";
var SISTEMAS = [
  "1-4-4-2",
  "1-4-3-3",
  "1-3-4-3",
  "1-4-2-3-1",
  "1-3-5-2",
  "1-5-3-2",
  "1-4-1-4-1",
  "1-3-3-1",
  "1-3-2-1",
  "1-2-3-1",
];
var FASES = [
  ["ao", "Ataque organizado", "Ej.: 4 llegadas al área tras circular por dentro"],
  ["do", "Defensa organizada", "Ej.: 2 ocasiones claras concedidas en bloque medio"],
  ["tad", "Transición ataque-defensa", "Ej.: 3 robos tras pérdida en campo rival"],
  ["tda", "Transición defensa-ataque", "Ej.: 5 contraataques, 2 acabaron en tiro"],
  ["abpf", "ABP a favor", "Ej.: 6 córners, 2 remates a puerta"],
  ["abpc", "ABP en contra", "Ej.: 1 gol de falta lateral, 3 córners defendidos"],
];
var FASES_TXT =
  "(ataque organizado, defensa organizada, transición ataque-defensa, transición defensa-ataque, ABP a favor, ABP en contra)";
var COMPETICIONES = ["Liga", "Copa", "Amistoso", "Torneo"];
function faseNom(clave) {
  var fase = FASES.find(function (cadaFase) {
    return cadaFase[0] === clave;
  });
  return fase ? fase[1] : "";
}
function temporadaDe(fecha) {
  if (!fecha) return "";
  var anio = +fecha.slice(0, 4),
    mes = +fecha.slice(5, 7),
    anioInicio = mes >= 7 ? anio : anio - 1;
  return anioInicio + "-" + String(anioInicio + 1).slice(2);
}
function rivalKey(nombre) {
  return String(nombre || "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}
/* Crear fichas: los entrenadores del equipo y coordinación (de cualquier equipo del club). */
function puedeFicha(idEquipo) {
  return !!SB && !S.readOnly && (ME.teams.indexOf(idEquipo) >= 0 || ME.owner);
}
/* Editar una ficha que ya existe: los entrenadores del equipo; coordinación solo las que creó ella.
   Las de un entrenador, coordinación las ve en solo lectura y sin sus apuntes. (Lo mismo comprueba la base de datos.) */
function puedeEditarFicha(idEquipo, fichaPartido) {
  if (!SB || S.readOnly) return false;
  if (ME.teams.indexOf(idEquipo) >= 0) return true;
  return !!ME.owner && (!fichaPartido || fichaPartido.autor === ME.uid);
}
function fichaDe(idPartido) {
  return S.fichas[idPartido] || null;
}
/* Datos del partido: el documento del calendario o, si no se puede leer, la copia guardada en la ficha */
function partidoDe(idPartido) {
  var partido = S.partidos[idPartido];
  if (partido) return partido;
  var fichaPartido = S.fichas[idPartido];
  return fichaPartido && fichaPartido.data && fichaPartido.data.partido
    ? Object.assign({ id: idPartido, equipo: fichaPartido.equipo }, fichaPartido.data.partido)
    : null;
}
function rivalesEquipo(idEquipo) {
  var vistos = {},
    rivales = [];
  partidosDe(idEquipo)
    .slice()
    .reverse()
    .forEach(function (partido) {
      var clave = rivalKey(partido.rival);
      if (clave && !vistos[clave]) {
        vistos[clave] = 1;
        rivales.push(partido.rival.trim());
      }
    });
  return rivales.sort(function (a, b) {
    return a.localeCompare(b, "es");
  });
}
/* La ida: la ficha anterior contra el mismo rival en la misma temporada */
function fichaIda(partido) {
  var claveRival = rivalKey(partido.rival),
    temporada = temporadaDe(partido.fecha);
  return (
    Object.keys(S.fichas)
      .map(function (id) {
        return S.fichas[id];
      })
      .filter(function (fichaPartido) {
        return (
          fichaPartido.partido_id !== partido.id &&
          fichaPartido.equipo === partido.equipo &&
          fichaPartido.temporada === temporada &&
          fichaPartido.rival === claveRival &&
          (fichaPartido.fecha || "") < partido.fecha
        );
      })
      .sort(function (a, b) {
        return (b.fecha || "").localeCompare(a.fecha || "");
      })[0] || null
  );
}
function idaOVuelta(partido) {
  return fichaIda(partido) ||
    partidosDe(partido.equipo).some(function (otro) {
      return (
        otro.id !== partido.id &&
        rivalKey(otro.rival) === rivalKey(partido.rival) &&
        temporadaDe(otro.fecha) === temporadaDe(partido.fecha) &&
        otro.fecha < partido.fecha
      );
    })
    ? "Vuelta"
    : "Ida";
}

async function cargaFichas() {
  if (!SB || !CUENTA) return;
  try {
    var respuestaFichas = await SB.from("fichas_partido").select("*").eq("club_id", CUENTA.club_id);
    if (respuestaFichas.error) throw respuestaFichas.error;
    var fichas = {};
    (respuestaFichas.data || []).forEach(function (fila) {
      fichas[fila.partido_id] = fila;
    });
    S.fichas = fichas;
    var respuestaApuntes = await SB.from("apuntes_privados")
      .select("partido_id,texto")
      .eq("club_id", CUENTA.club_id)
      .eq("user_id", ME.uid);
    var apuntes = {};
    (respuestaApuntes.data || []).forEach(function (fila) {
      apuntes[fila.partido_id] = fila.texto;
    });
    S.apuntes = apuntes;
    S.fichasOk = true;
    S.fichasErr = "";
  } catch (e) {
    S.fichasErr = (e && e.message) || "error";
  }
  if (S.ready) softRender();
}

/* ---------- Apartado «Partidos» del equipo ---------- */
function vPartidosAcceso(equipo) {
  if (!SB) return "";
  var temp = temporadaDe(today()),
    numPartidos = partidosDe(equipo.id).filter(function (partido) {
      return temporadaDe(partido.fecha) === temp;
    }).length;
  return (
    '<button type="button" class="card fp-acceso" data-fp="lista" data-t="' +
    esc(equipo.id) +
    '"><span><b>Partidos</b><span class="isub">Temporada ' +
    esc(temp) +
    " · " +
    numPartidos +
    (numPartidos === 1 ? " partido" : " partidos") +
    ' · ficha de cada partido</span></span><span aria-hidden="true">›</span></button>'
  );
}
function estadoFichaPill(partido) {
  var fichaPartido = fichaDe(partido.id);
  if (!fichaPartido) return '<span class="pill">Sin ficha</span>';
  return fichaPartido.estado === "cerrada"
    ? '<span class="pill ok">Ficha cerrada</span>'
    : '<span class="pill mid">Ficha en borrador</span>';
}
function vPartidosLista() {
  var equipo = team(S.view.t);
  if (!equipo) return vHome();
  var temps = {};
  partidosDe(equipo.id).forEach(function (partido) {
    temps[temporadaDe(partido.fecha)] = 1;
  });
  var actual = temporadaDe(today());
  temps[actual] = 1;
  var temp = S.view.temp || actual,
    lista = partidosDe(equipo.id).filter(function (partido) {
      return temporadaDe(partido.fecha) === temp;
    });
  var html =
    '<div class="subbar"><div class="inner"><button type="button" data-act="home">‹ Volver</button><span class="sbt">' +
    esc(equipo.n) +
    ' · Partidos</span></div></div><main class="inner">';
  html += '<div class="section-h"><h2>Partidos</h2><span>Temporada ' + esc(temp) + "</span></div>";
  var clavesTemporada = Object.keys(temps).sort().reverse();
  if (clavesTemporada.length > 1)
    html +=
      '<div class="row" style="margin-bottom:10px">' +
      clavesTemporada
        .map(function (temporada) {
          return (
            '<button type="button" class="chip" data-fp="temp" data-v="' +
            esc(temporada) +
            '" aria-pressed="' +
            (temporada === temp) +
            '">' +
            esc(temporada) +
            "</button>"
          );
        })
        .join("") +
      "</div>";
  if (S.fichasErr)
    html +=
      '<p class="banner">Las fichas de partido todavía no están activadas en la base de datos (falta aplicar <b>fichas-partido.sql</b>).</p>';
  if (puedeFicha(equipo.id))
    html += S.view.nuevo
      ? vNuevoPartidoFicha(equipo)
      : '<button type="button" class="btn" data-fp="nuevo" style="margin-bottom:12px">+ Nuevo partido</button>';
  if (ME.owner && ME.teams.indexOf(equipo.id) < 0)
    html +=
      '<p class="note">Como coordinación puedes crear y rellenar fichas. Las que hace el entrenador las ves en solo lectura y sin sus apuntes privados.</p>';
  html += lista.length
    ? '<ul class="list">' +
      lista
        .map(function (partido) {
          return (
            '<li><button type="button" class="item" data-pt="abrir" data-id="' +
            esc(partido.id) +
            '"><span class="date partido-d">' +
            fdate(partido.fecha, "day") +
            "<small>" +
            fdate(partido.fecha, "mon") +
            "</small></span>" +
            '<span><span class="iname">' +
            esc(vsTxt(partido)) +
            '</span><span class="isub">' +
            [
              partido.tipo || "Liga",
              partido.jornada ? "Jornada " + partido.jornada : "",
              idaOVuelta(partido),
              partido.local ? "En casa" : "Fuera",
            ]
              .filter(Boolean)
              .map(esc)
              .join(" · ") +
            "</span>" +
            '<span class="tags">' +
            resPill(partido) +
            estadoFichaPill(partido) +
            '</span></span><span aria-hidden="true">›</span></button></li>'
          );
        })
        .join("") +
      "</ul>"
    : '<div class="empty"><strong>Sin partidos esta temporada</strong>' +
      (puedeFicha(equipo.id) ? "Pulsa «Nuevo partido» para crear el primero." : "") +
      "</div>";
  return html + "</main>";
}
function rivalSelect(equipo, seleccionado, id) {
  var rivales = rivalesEquipo(equipo.id),
    nuevo = !rivales.length || seleccionado === "__nuevo__";
  return (
    '<div class="field"><label for="' +
    id +
    '">Rival</label><select id="' +
    id +
    '" data-fp-rival>' +
    '<option value="">Elige el rival…</option>' +
    rivales
      .map(function (rival) {
        return (
          "<option" + (seleccionado === rival ? " selected" : "") + ">" + esc(rival) + "</option>"
        );
      })
      .join("") +
    '<option value="__nuevo__"' +
    (nuevo ? " selected" : "") +
    ">+ Rival nuevo…</option></select>" +
    '<input id="' +
    id +
    '-n" placeholder="Nombre del rival nuevo" style="margin-top:6px' +
    (nuevo ? "" : ";display:none") +
    '" autocomplete="off"></div>'
  );
}
function vNuevoPartidoFicha(equipo) {
  return (
    '<div class="card fp-nuevo"><b class="fp-h3">Nuevo partido</b><div class="grid2" style="margin-top:8px">' +
    rivalSelect(equipo, "", "nf-r") +
    '<div class="field"><label for="nf-f">Fecha</label><input id="nf-f" type="date" value="' +
    esc(today()) +
    '"></div>' +
    '<div class="field"><label for="nf-h">Hora</label><input id="nf-h" type="time"></div>' +
    '<div class="field"><label for="nf-c">Campo</label><input id="nf-c"></div>' +
    '<div class="field"><label for="nf-t">Competición</label><select id="nf-t">' +
    COMPETICIONES.map(function (competicion) {
      return "<option>" + competicion + "</option>";
    }).join("") +
    "</select></div>" +
    '<div class="field"><label for="nf-l">Condición</label><select id="nf-l"><option value="1">Local</option><option value="0">Visitante</option></select></div>' +
    '<div class="field"><label for="nf-j">Jornada</label><input id="nf-j" inputmode="numeric" maxlength="4"></div></div>' +
    '<div class="row" style="margin-top:8px"><button type="button" class="btn" data-fp="crear" data-t="' +
    esc(equipo.id) +
    '">Crear partido</button><button type="button" class="btn ghost" data-fp="nuevoNo">Cancelar</button></div></div>'
  );
}

/* ---------- La ficha ---------- */
function fichaVacia() {
  return {
    sisPropio: "",
    sisRival: "",
    cambios: [],
    goles: [],
    fases: {},
    rivalTxt: "",
    mas: [],
    menos: [],
    idaVuelta: "",
  };
}
function sisSelect(id, valor) {
  var otro = valor && SISTEMAS.indexOf(valor) < 0;
  return (
    '<select id="' +
    id +
    '" data-fp-sis>' +
    '<option value="">—</option>' +
    SISTEMAS.map(function (sistema) {
      return "<option" + (sistema === valor ? " selected" : "") + ">" + sistema + "</option>";
    }).join("") +
    '<option value="__otro__"' +
    (otro ? " selected" : "") +
    ">Otro…</option></select>" +
    '<input id="' +
    id +
    '-o" placeholder="Escribe el sistema (p. ej. 1-4-4-1-1)" maxlength="20" value="' +
    esc(otro ? valor : "") +
    '" style="margin-top:6px' +
    (otro ? "" : ";display:none") +
    '">'
  );
}
function sisVal(id) {
  var selector = document.getElementById(id);
  if (!selector) return "";
  return selector.value === "__otro__"
    ? (document.getElementById(id + "-o").value || "").trim()
    : selector.value;
}
function v(id) {
  var el = document.getElementById(id);
  return el ? el.value : "";
}
/* Pasa lo escrito en pantalla a la copia de trabajo (S.view.f) */
function leerFicha() {
  var fichaPartido = S.view.f,
    partido = S.view.pd;
  if (!fichaPartido) return;
  partido.rival = (v("fd-r") === "__nuevo__" ? v("fd-r-n") : v("fd-r")).trim() || partido.rival;
  partido.fecha = v("fd-f") || partido.fecha;
  partido.hora = v("fd-h");
  partido.campo = v("fd-c").trim();
  partido.tipo = v("fd-t");
  partido.local = v("fd-l") === "1";
  partido.jornada = v("fd-j").trim();
  partido.gf = v("fd-gf") === "" ? null : +v("fd-gf");
  partido.gc = v("fd-gc") === "" ? null : +v("fd-gc");
  fichaPartido.idaVuelta = v("fd-iv");
  fichaPartido.sisPropio = sisVal("fd-sp");
  fichaPartido.sisRival = sisVal("fd-sr");
  fichaPartido.cambios = fichaPartido.cambios.map(function (cambio, i) {
    return {
      eq: v("fc-eq-" + i),
      min: v("fc-min-" + i),
      marcador: v("fc-mar-" + i).trim(),
      de: sisVal("fc-de-" + i),
      a: sisVal("fc-a-" + i),
      motivo: v("fc-mot-" + i).trim(),
    };
  });
  fichaPartido.goles = fichaPartido.goles.map(function (gol, i) {
    return {
      lado: v("fg-lado-" + i),
      min: v("fg-min-" + i),
      origen: v("fg-or-" + i),
      desc: v("fg-desc-" + i).trim(),
    };
  });
  FASES.forEach(function (fase) {
    var notasFase = fichaPartido.fases[fase[0]] || {};
    notasFase.t = v("ff-" + fase[0])
      .slice(0, 150)
      .trim();
    fichaPartido.fases[fase[0]] = notasFase;
  });
  fichaPartido.rivalTxt = v("fd-rival-txt").trim();
  ["mas", "menos"].forEach(function (lista) {
    fichaPartido[lista] = fichaPartido[lista].map(function (jugador, i) {
      return {
        dorsal: v("fj-" + lista + "-d-" + i).trim(),
        pos: v("fj-" + lista + "-p-" + i).trim(),
        txt: v("fj-" + lista + "-t-" + i).trim(),
      };
    });
  });
  S.view.apunte = v("fd-apuntes");
}
function vPartido() {
  var partidoGuardado = partidoDe(S.view.id);
  if (!partidoGuardado) return vHome();
  var equipo = team(partidoGuardado.equipo),
    fichaGuardada = fichaDe(partidoGuardado.id);
  var esMia = puedeEditarFicha(partidoGuardado.equipo, fichaGuardada),
    edita = esMia && !(fichaGuardada && fichaGuardada.estado === "cerrada" && !S.view.reabrir);
  if (!edita) return vFichaLectura(partidoGuardado, fichaGuardada, esMia);
  if (!S.view.f) {
    S.view.f = Object.assign(
      fichaVacia(),
      fichaGuardada ? JSON.parse(JSON.stringify(fichaGuardada.data || {})) : {},
    );
    S.view.pd = JSON.parse(JSON.stringify(partidoGuardado));
    S.view.apunte = S.apuntes[partidoGuardado.id] || "";
  }
  var fichaPartido = S.view.f,
    partido = S.view.pd,
    fichaDeIda = fichaIda(partido);
  var html =
    '<div class="subbar"><div class="inner"><button type="button" data-fp="lista" data-t="' +
    esc(partido.equipo) +
    '">‹ Partidos</button><span class="sbt">' +
    esc(equipo ? equipo.n : "") +
    ' · Ficha de partido</span></div></div><main class="inner fp">';
  html +=
    '<div class="fp-cab"><div><span class="fp-eyebrow">' +
    esc(
      [
        partido.jornada ? "Jornada " + partido.jornada : "",
        fichaPartido.idaVuelta || idaOVuelta(partido),
      ]
        .filter(Boolean)
        .join(" · "),
    ) +
    "</span><h2>" +
    esc(vsTxt(partido)) +
    "</h2>" +
    '<span class="isub">' +
    (fichaGuardada
      ? fichaGuardada.estado === "cerrada"
        ? "Ficha cerrada (reabierta para editar)"
        : "Borrador guardado " + esc(horaCorta(fichaGuardada.actualizado))
      : "Ficha nueva") +
    " · " +
    (ME.teams.indexOf(partido.equipo) >= 0
      ? "La ve coordinación, sin tus apuntes"
      : "Ficha de coordinación; el entrenador del equipo también puede completarla") +
    "</span></div></div>";
  if (fichaDeIda) html += vResumenIda(fichaDeIda);
  // Datos
  html +=
    '<section class="card fp-sec"><h3 class="fp-h3">Datos del partido</h3><div class="grid2">' +
    rivalSelect(equipo, partido.rival, "fd-r") +
    '<div class="field"><label for="fd-f">Fecha</label><input id="fd-f" type="date" value="' +
    esc(partido.fecha) +
    '"></div>' +
    '<div class="field"><label for="fd-h">Hora</label><input id="fd-h" type="time" value="' +
    esc(partido.hora || "") +
    '"></div>' +
    '<div class="field"><label for="fd-c">Campo</label><input id="fd-c" value="' +
    esc(partido.campo || "") +
    '"></div>' +
    '<div class="field"><label for="fd-t">Competición</label><select id="fd-t">' +
    COMPETICIONES.map(function (c) {
      return (
        "<option" + ((partido.tipo || "Liga") === c ? " selected" : "") + ">" + c + "</option>"
      );
    }).join("") +
    "</select></div>" +
    '<div class="field"><label for="fd-l">Condición</label><select id="fd-l"><option value="1"' +
    (partido.local ? " selected" : "") +
    '>Local</option><option value="0"' +
    (partido.local ? "" : " selected") +
    ">Visitante</option></select></div>" +
    '<div class="field"><label for="fd-j">Jornada</label><input id="fd-j" inputmode="numeric" maxlength="4" value="' +
    esc(partido.jornada || "") +
    '"></div>' +
    '<div class="field"><label for="fd-iv">Ida o vuelta</label><select id="fd-iv">' +
    ["", "Ida", "Vuelta"]
      .map(function (x) {
        return (
          '<option value="' +
          x +
          '"' +
          ((fichaPartido.idaVuelta || "") === x ? " selected" : "") +
          ">" +
          (x || "Automático (" + idaOVuelta(partido) + ")") +
          "</option>"
        );
      })
      .join("") +
    "</select></div></div></section>";
  // Sistemas
  html +=
    '<section class="card fp-sec"><h3 class="fp-h3">Sistemas de juego</h3><p class="note">Sistema con el que empieza cada equipo y cada cambio durante el partido.</p><div class="grid2">' +
    '<div class="field"><label for="fd-sp">Sistema inicial · ' +
    esc(S.clubName || "Nosotros") +
    "</label>" +
    sisSelect("fd-sp", fichaPartido.sisPropio) +
    "</div>" +
    '<div class="field"><label for="fd-sr">Sistema inicial · Rival</label>' +
    sisSelect("fd-sr", fichaPartido.sisRival) +
    "</div></div>" +
    '<h4 class="fp-h4">Cambios de sistema</h4>' +
    fichaPartido.cambios
      .map(function (c, i) {
        return (
          '<div class="fp-fila"><div class="grid2">' +
          '<div class="field"><label for="fc-eq-' +
          i +
          '">Equipo</label><select id="fc-eq-' +
          i +
          '"><option value="propio"' +
          (c.eq === "propio" ? " selected" : "") +
          '>Propio</option><option value="rival"' +
          (c.eq === "rival" ? " selected" : "") +
          ">Rival</option></select></div>" +
          '<div class="row fp-mini"><div class="field"><label for="fc-min-' +
          i +
          '">Minuto</label><input id="fc-min-' +
          i +
          '" type="number" min="0" max="130" value="' +
          esc(c.min || "") +
          '"></div>' +
          '<div class="field"><label for="fc-mar-' +
          i +
          '">Marcador</label><input id="fc-mar-' +
          i +
          '" placeholder="2-0" maxlength="7" value="' +
          esc(c.marcador || "") +
          '"></div></div>' +
          '<div class="field"><label for="fc-de-' +
          i +
          '">Sistema anterior</label>' +
          sisSelect("fc-de-" + i, c.de) +
          "</div>" +
          '<div class="field"><label for="fc-a-' +
          i +
          '">Sistema nuevo</label>' +
          sisSelect("fc-a-" + i, c.a) +
          "</div></div>" +
          '<div class="field"><label for="fc-mot-' +
          i +
          '">Motivo (una línea)</label><input id="fc-mot-' +
          i +
          '" maxlength="120" value="' +
          esc(c.motivo || "") +
          '"></div>' +
          '<button type="button" class="btn small ghost" data-fp="quitar" data-l="cambios" data-i="' +
          i +
          '">Quitar cambio</button></div>'
        );
      })
      .join("") +
    '<button type="button" class="btn small" data-fp="anadir" data-l="cambios">+ Añadir cambio</button></section>';
  // Resultado y goles
  html +=
    '<section class="card fp-sec"><h3 class="fp-h3">Resultado</h3><div class="fp-marcador"><div class="field"><label for="fd-gf">' +
    esc(S.clubName || "Nosotros") +
    '</label><input id="fd-gf" type="number" min="0" max="99" value="' +
    esc(partido.gf == null ? "" : partido.gf) +
    '"></div><span aria-hidden="true">–</span>' +
    '<div class="field"><label for="fd-gc">' +
    esc(partido.rival || "Rival") +
    '</label><input id="fd-gc" type="number" min="0" max="99" value="' +
    esc(partido.gc == null ? "" : partido.gc) +
    '"></div></div>' +
    '<h4 class="fp-h4">Origen de cada gol</h4>' +
    fichaPartido.goles
      .map(function (gol, i) {
        return (
          '<div class="fp-fila"><div class="grid2"><div class="row fp-mini"><div class="field"><label for="fg-lado-' +
          i +
          '">Gol</label><select id="fg-lado-' +
          i +
          '"><option value="favor"' +
          (gol.lado !== "contra" ? " selected" : "") +
          '>A favor</option><option value="contra"' +
          (gol.lado === "contra" ? " selected" : "") +
          ">En contra</option></select></div>" +
          '<div class="field"><label for="fg-min-' +
          i +
          '">Minuto</label><input id="fg-min-' +
          i +
          '" type="number" min="0" max="130" value="' +
          esc(gol.min || "") +
          '"></div></div>' +
          '<div class="field"><label for="fg-or-' +
          i +
          '">Origen</label><select id="fg-or-' +
          i +
          '"><option value="">Elige…</option>' +
          FASES.map(function (x) {
            return (
              '<option value="' +
              x[0] +
              '"' +
              (gol.origen === x[0] ? " selected" : "") +
              ">" +
              x[1] +
              "</option>"
            );
          }).join("") +
          "</select></div></div>" +
          '<div class="field"><label for="fg-desc-' +
          i +
          '">Cómo llegó el gol</label><input id="fg-desc-' +
          i +
          '" maxlength="150" value="' +
          esc(gol.desc || "") +
          '" placeholder="Ej.: pérdida del pivote en salida y disparo desde la frontal"></div>' +
          '<button type="button" class="btn small ghost" data-fp="quitar" data-l="goles" data-i="' +
          i +
          '">Quitar gol</button></div>'
        );
      })
      .join("") +
    '<button type="button" class="btn small" data-fp="anadir" data-l="goles">+ Añadir gol</button></section>';
  // Valoración propia
  html +=
    '<section class="card fp-sec"><h3 class="fp-h3">Valoración de nuestro equipo</h3><p class="note">Nota de 1 a 5 y una frase basada en hechos, no en opiniones (máx. 150 caracteres).</p>' +
    FASES.map(function (x) {
      var notasFase = fichaPartido.fases[x[0]] || {},
        texto = notasFase.t || "";
      return (
        '<div class="fp-fase"><div class="fp-fase-top"><b id="fl-' +
        x[0] +
        '">' +
        x[1] +
        '</b><span class="fp-notas" role="radiogroup" aria-labelledby="fl-' +
        x[0] +
        '">' +
        [1, 2, 3, 4, 5]
          .map(function (puntos) {
            return (
              '<button type="button" class="fp-nota" role="radio" aria-checked="' +
              (notasFase.n === puntos) +
              '" aria-label="Nota ' +
              puntos +
              '" data-fp="nota" data-k="' +
              x[0] +
              '" data-n="' +
              puntos +
              '">' +
              puntos +
              "</button>"
            );
          })
          .join("") +
        "</span></div>" +
        '<textarea id="ff-' +
        x[0] +
        '" maxlength="150" rows="2" aria-labelledby="fl-' +
        x[0] +
        '" placeholder="' +
        esc(x[2]) +
        '" data-fp-cont="fc-' +
        x[0] +
        '">' +
        esc(texto) +
        '</textarea><span class="fp-cont" id="fc-' +
        x[0] +
        '">' +
        texto.length +
        "/150</span></div>"
      );
    }).join("") +
    "</section>";
  // Rival
  html +=
    '<section class="card fp-sec"><h3 class="fp-h3">Valoración del rival</h3><p class="note">' +
    FASES_TXT +
    '</p><textarea id="fd-rival-txt" rows="5" aria-label="Valoración del rival">' +
    esc(fichaPartido.rivalTxt || "") +
    "</textarea></section>";
  html +=
    '<section class="card fp-sec"><h3 class="fp-h3">Jugadores del rival</h3>' +
    [
      ["mas", "Más daño nos hicieron"],
      ["menos", "Menos daño nos hicieron"],
    ]
      .map(function (lista) {
        return (
          '<h4 class="fp-h4">' +
          lista[1] +
          "</h4>" +
          fichaPartido[lista[0]]
            .map(function (jugador, i) {
              var prefijo = "fj-" + lista[0];
              return (
                '<div class="fp-jug"><div class="field"><label for="' +
                prefijo +
                "-d-" +
                i +
                '">Dorsal</label><input id="' +
                prefijo +
                "-d-" +
                i +
                '" inputmode="numeric" maxlength="3" value="' +
                esc(jugador.dorsal || "") +
                '"></div>' +
                '<div class="field"><label for="' +
                prefijo +
                "-p-" +
                i +
                '">Posición</label><input id="' +
                prefijo +
                "-p-" +
                i +
                '" maxlength="30" value="' +
                esc(jugador.pos || "") +
                '"></div>' +
                '<div class="field fp-jug-t"><label for="' +
                prefijo +
                "-t-" +
                i +
                '">Una línea</label><input id="' +
                prefijo +
                "-t-" +
                i +
                '" maxlength="120" value="' +
                esc(jugador.txt || "") +
                '"></div>' +
                '<button type="button" class="btn small ghost" data-fp="quitar" data-l="' +
                lista[0] +
                '" data-i="' +
                i +
                '" aria-label="Quitar jugador">Quitar</button></div>'
              );
            })
            .join("") +
          '<button type="button" class="btn small" data-fp="anadir" data-l="' +
          lista[0] +
          '">+ Añadir jugador</button>'
        );
      })
      .join("") +
    "</section>";
  // Apuntes privados
  html +=
    '<section class="card fp-sec fp-priv"><h3 class="fp-h3"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg> Mis apuntes privados</h3>' +
    '<p class="note"><b>Solo los ves tú.</b> Coordinación no tiene acceso a este apartado.</p><textarea id="fd-apuntes" rows="5" maxlength="5000" aria-label="Mis apuntes privados">' +
    esc(S.view.apunte || "") +
    "</textarea></section>";
  html +=
    '<div class="fp-acciones"><button type="button" class="btn ghost" data-fp="guardar">Guardar</button><button type="button" class="btn" data-fp="cerrar">Cerrar ficha</button></div>';
  return html + "</main>";
}
function horaCorta(marcaTiempo) {
  if (!marcaTiempo) return "";
  var fecha = new Date(marcaTiempo);
  return isNaN(fecha)
    ? ""
    : fecha.toLocaleDateString("es-ES", { day: "2-digit", month: "2-digit" }) +
        " " +
        fecha.toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" });
}
function golesTxt(fichaPartido, lado) {
  var goles = (fichaPartido.goles || []).filter(function (gol) {
    return (gol.lado || "favor") === lado;
  });
  return goles.length
    ? goles
        .map(function (gol) {
          return (
            (faseNom(gol.origen) || "Sin origen") +
            (gol.min ? " (" + gol.min + "′)" : "") +
            (gol.desc ? ": " + gol.desc : "")
          );
        })
        .join("; ")
    : "Ninguno";
}
function jugadoresHtml(fichaPartido) {
  var lineas = [];
  (fichaPartido.mas || []).forEach(function (jugador) {
    lineas.push([jugador, "Más daño"]);
  });
  (fichaPartido.menos || []).forEach(function (jugador) {
    lineas.push([jugador, "Menos daño"]);
  });
  return lineas.length
    ? '<ul class="fp-jl">' +
        lineas
          .map(function (entrada) {
            return (
              '<li><span class="fp-dorsal">' +
              esc(entrada[0].dorsal || "–") +
              "</span><span><b>" +
              esc(entrada[1]) +
              "</b>" +
              (entrada[0].pos ? " · " + esc(entrada[0].pos) : "") +
              "<br>" +
              esc(entrada[0].txt || "") +
              "</span></li>"
            );
          })
          .join("") +
        "</ul>"
    : '<p class="note">Sin jugadores anotados.</p>';
}
function notasHtml(fichaPartido) {
  return (
    '<div class="fp-notas-res">' +
    FASES.map(function (fase) {
      var notasFase = (fichaPartido.fases || {})[fase[0]] || {};
      return "<div><span>" + fase[1] + "</span><b>" + (notasFase.n || "–") + "</b></div>";
    }).join("") +
    "</div>"
  );
}
/* Pantalla 2: resumen de la ida arriba de la ficha de vuelta */
function vResumenIda(fichaAnterior) {
  var partidoIda = partidoDe(fichaAnterior.partido_id) || {},
    datos = fichaAnterior.data || {};
  var cambiosR = (datos.cambios || []).filter(function (cambio) {
    return cambio.eq === "rival";
  });
  var html =
    '<section class="card fp-ida"><span class="fp-eyebrow">Ya jugasteis contra este rival</span><h3 class="fp-h3">Ida' +
    (partidoIda.jornada ? " · Jornada " + esc(partidoIda.jornada) : "") +
    (resTxt(partidoIda) ? " · " + esc(vsTxt(partidoIda)) + " " + esc(resTxt(partidoIda)) : "") +
    "</h3>";
  html +=
    '<div class="fp-ida-g"><div><h4 class="fp-h4">Sistemas del rival</h4><p>Empezaron en <b>' +
    esc(datos.sisRival || "—") +
    "</b>." +
    cambiosR
      .map(function (cambio) {
        return (
          " Min. " +
          esc(cambio.min || "?") +
          (cambio.marcador ? ", con " + esc(cambio.marcador) : "") +
          ": pasaron a <b>" +
          esc(cambio.a || "?") +
          "</b>" +
          (cambio.motivo ? " (" + esc(cambio.motivo) + ")" : "") +
          "."
        );
      })
      .join("") +
    "</p></div>";
  html +=
    '<div><h4 class="fp-h4">Goles de la ida</h4><p><b>A favor:</b> ' +
    esc(golesTxt(datos, "favor")) +
    ".<br><b>En contra:</b> " +
    esc(golesTxt(datos, "contra")) +
    ".</p></div></div>";
  html +=
    '<h4 class="fp-h4">Cómo jugó el rival en la ida</h4><p class="fp-texto">' +
    esc(datos.rivalTxt || "Sin valoración.") +
    "</p>";
  html += '<h4 class="fp-h4">Jugadores a tener en cuenta</h4>' + jugadoresHtml(datos);
  html +=
    '<h4 class="fp-h4">Cómo estuvimos nosotros en la ida</h4><p class="note">Nota de 1 a 5 por fase.</p>' +
    notasHtml(datos);
  var apunte = S.apuntes[fichaAnterior.partido_id];
  if (apunte)
    html +=
      '<div class="fp-priv-res"><h4 class="fp-h4">Tus apuntes privados de la ida · solo los ves tú</h4><p class="fp-texto">' +
      esc(apunte) +
      "</p></div>";
  return (
    html +
    '<button type="button" class="btn small ghost" data-pt="abrir" data-id="' +
    esc(fichaAnterior.partido_id) +
    '">Abrir ficha completa de la ida</button></section>'
  );
}
/* Pantalla 3: ficha en solo lectura (coordinación, o el entrenador con la ficha cerrada) */
function vFichaLectura(partido, fichaGuardada, esMio) {
  var equipo = team(partido.equipo),
    datos = (fichaGuardada && fichaGuardada.data) || {},
    coord = ME.owner && !esMio;
  var html =
    '<div class="subbar"><div class="inner">' +
    (S.miBaja
      ? '<button type="button" data-act="home">‹ Mis fichas</button>'
      : '<button type="button" data-fp="lista" data-t="' +
        esc(partido.equipo) +
        '">‹ Partidos</button>') +
    '<span class="sbt">' +
    esc(equipo ? equipo.n : "") +
    " · Ficha de partido" +
    (coord ? " · Coordinación" : "") +
    '</span></div></div><main class="inner fp">';
  html +=
    '<div class="fp-cab"><div><span class="fp-eyebrow">' +
    esc(
      [partido.jornada ? "Jornada " + partido.jornada : "", datos.idaVuelta || idaOVuelta(partido)]
        .filter(Boolean)
        .join(" · "),
    ) +
    "</span><h2>" +
    esc(vsTxt(partido)) +
    "</h2>" +
    '<span class="isub">' +
    (fichaGuardada
      ? "Ficha de " +
        esc(fichaGuardada.autor_nombre || "el entrenador") +
        " · " +
        (fichaGuardada.estado === "cerrada"
          ? "cerrada el " + esc(new Date(fichaGuardada.cerrada_en).toLocaleDateString("es-ES"))
          : "en borrador")
      : "El entrenador todavía no ha rellenado la ficha") +
    "</span></div>" +
    (coord && fichaGuardada && SB
      ? '<button type="button" class="btn" data-fp="comentar">Comentar al entrenador (correo)</button>'
      : "") +
    "</div>";
  if (coord && S.view.comentar)
    html +=
      '<section class="card fp-sec"><h3 class="fp-h3">Comentario para ' +
      esc(fichaGuardada.autor_nombre || "el entrenador") +
      '</h3><p class="note">Le llega por correo con un enlace a esta ficha. El comentario no se guarda en Metodix.</p>' +
      '<textarea id="fp-com" rows="5" maxlength="3000" aria-label="Comentario"></textarea><div class="row" style="margin-top:8px"><button type="button" class="btn" data-fp="enviarCom">Enviar correo</button><button type="button" class="btn ghost" data-fp="comentarNo">Cancelar</button></div></section>';
  if (esMio && !coord && fichaIda(partido)) html += vResumenIda(fichaIda(partido));
  html +=
    '<section class="card fp-sec"><h3 class="fp-h3">Datos del partido</h3><dl class="fp-datos">' +
    [
      ["Rival", partido.rival],
      ["Fecha", fdate(partido.fecha, "short")],
      ["Hora", partido.hora],
      ["Campo", partido.campo],
      ["Competición", partido.tipo || "Liga"],
      ["Condición", partido.local ? "Local" : "Visitante"],
      ["Jornada", partido.jornada],
      ["Ida o vuelta", datos.idaVuelta || idaOVuelta(partido)],
    ]
      .map(function (dato) {
        return "<div><dt>" + dato[0] + "</dt><dd>" + esc(dato[1] || "—") + "</dd></div>";
      })
      .join("") +
    "</dl></section>";
  if (!fichaGuardada) return html + "</main>";
  html +=
    '<section class="card fp-sec"><h3 class="fp-h3">Sistemas de juego</h3><dl class="fp-datos"><div><dt>Sistema inicial · ' +
    esc(S.clubName || "Nosotros") +
    "</dt><dd>" +
    esc(datos.sisPropio || "—") +
    "</dd></div><div><dt>Sistema inicial · Rival</dt><dd>" +
    esc(datos.sisRival || "—") +
    "</dd></div></dl>" +
    ((datos.cambios || []).length
      ? '<h4 class="fp-h4">Cambios de sistema</h4><ul class="fp-lista">' +
        datos.cambios
          .map(function (cambio) {
            return (
              "<li><b>" +
              (cambio.eq === "rival" ? "Rival" : "Propio") +
              " · " +
              esc(cambio.min || "?") +
              "′" +
              (cambio.marcador ? " · " + esc(cambio.marcador) : "") +
              "</b> " +
              esc((cambio.de || "?") + " → " + (cambio.a || "?")) +
              (cambio.motivo ? '<br><span class="isub">' + esc(cambio.motivo) + "</span>" : "") +
              "</li>"
            );
          })
          .join("") +
        "</ul>"
      : "") +
    "</section>";
  html +=
    '<section class="card fp-sec"><h3 class="fp-h3">Resultado</h3><p class="fp-res-big">' +
    esc(resTxt(partido) || "—") +
    "</p>" +
    ((datos.goles || []).length
      ? '<h4 class="fp-h4">Origen de cada gol</h4><ul class="fp-lista">' +
        datos.goles
          .map(function (gol) {
            return (
              "<li><b>" +
              (gol.min ? esc(gol.min) + "′ · " : "") +
              (gol.lado === "contra" ? "En contra" : "A favor") +
              " · " +
              esc(faseNom(gol.origen) || "Sin origen") +
              "</b>" +
              (gol.desc ? '<br><span class="isub">' + esc(gol.desc) + "</span>" : "") +
              "</li>"
            );
          })
          .join("") +
        "</ul>"
      : "") +
    "</section>";
  html +=
    '<section class="card fp-sec"><h3 class="fp-h3">Valoración de nuestro equipo</h3>' +
    FASES.map(function (fase) {
      var notasFase = (datos.fases || {})[fase[0]] || {};
      return (
        '<div class="fp-fase"><div class="fp-fase-top"><b>' +
        fase[1] +
        '</b><span class="fp-notas">' +
        [1, 2, 3, 4, 5]
          .map(function (puntos) {
            return (
              '<span class="fp-nota' +
              (notasFase.n === puntos ? " on" : "") +
              '">' +
              puntos +
              "</span>"
            );
          })
          .join("") +
        '</span></div><p class="fp-texto">' +
        esc(notasFase.t || "—") +
        "</p></div>"
      );
    }).join("") +
    "</section>";
  html +=
    '<section class="card fp-sec"><h3 class="fp-h3">Valoración del rival</h3><p class="note">' +
    FASES_TXT +
    '</p><p class="fp-texto">' +
    esc(datos.rivalTxt || "—") +
    "</p></section>";
  html +=
    '<section class="card fp-sec"><h3 class="fp-h3">Jugadores del rival</h3>' +
    jugadoresHtml(datos) +
    "</section>";
  if (!coord && S.apuntes[partido.id])
    html +=
      '<section class="card fp-sec fp-priv"><h3 class="fp-h3">Mis apuntes privados</h3><p class="note"><b>Solo los ves tú.</b></p><p class="fp-texto">' +
      esc(S.apuntes[partido.id]) +
      "</p></section>";
  if (esMio && !coord && !S.readOnly)
    html +=
      '<div class="fp-acciones"><button type="button" class="btn ghost" data-fp="reabrir">Reabrir para editar</button></div>';
  return html + "</main>";
}

/* ---------- Coordinación: todas las fichas del club ---------- */
function vFichasCoord() {
  if (!SB || !ME.owner) return "";
  var fichas = Object.keys(S.fichas)
    .map(function (clave) {
      return S.fichas[clave];
    })
    .filter(function (fichaPartido) {
      return partidoDe(fichaPartido.partido_id);
    })
    .sort(function (a, b) {
      return (b.fecha || "").localeCompare(a.fecha || "");
    });
  var html =
    '<div class="section-h"><h2>Fichas de partido</h2><span>' + fichas.length + "</span></div>";
  if (S.fichasErr)
    return (
      html + '<p class="banner">Falta aplicar <b>fichas-partido.sql</b> en la base de datos.</p>'
    );
  if (!fichas.length)
    return (
      html +
      '<p class="note">Todavía no hay fichas. Las rellenan los entrenadores desde «Partidos» en su equipo.</p>'
    );
  return (
    html +
    '<ul class="list">' +
    fichas
      .slice(0, S.view.fichasTodas ? 500 : 6)
      .map(function (fichaPartido) {
        var partido = partidoDe(fichaPartido.partido_id),
          equipo = team(fichaPartido.equipo);
        return (
          '<li><button type="button" class="item" data-pt="abrir" data-id="' +
          esc(partido.id) +
          '"><span class="date partido-d">' +
          fdate(partido.fecha, "day") +
          "<small>" +
          fdate(partido.fecha, "mon") +
          '</small></span><span><span class="iname">' +
          esc((equipo ? equipo.n + " · " : "") + vsTxt(partido)) +
          '</span><span class="isub">' +
          esc(fichaPartido.autor_nombre || "") +
          '</span><span class="tags">' +
          resPill(partido) +
          estadoFichaPill(partido) +
          '</span></span><span aria-hidden="true">›</span></button></li>'
        );
      })
      .join("") +
    "</ul>" +
    (fichas.length > 6 && !S.view.fichasTodas
      ? '<button type="button" class="btn small ghost" data-fp="todas">Ver las ' +
        fichas.length +
        " fichas</button>"
      : "")
  );
}

/* ---------- Acciones ---------- */
document.addEventListener("change", function (e) {
  var s = e.target;
  if (s.matches("[data-fp-sis]")) {
    var o = document.getElementById(s.id + "-o");
    if (o) {
      o.style.display = s.value === "__otro__" ? "" : "none";
      if (s.value === "__otro__") o.focus();
    }
  }
  if (s.matches("[data-fp-rival]")) {
    var n = document.getElementById(s.id + "-n");
    if (n) {
      n.style.display = s.value === "__nuevo__" ? "" : "none";
      if (s.value === "__nuevo__") n.focus();
    }
  }
});
document.addEventListener("input", function (e) {
  var s = e.target;
  if (s.dataset && s.dataset.fpCont) {
    var c = document.getElementById(s.dataset.fpCont);
    if (c) c.textContent = s.value.length + "/150";
  }
});
document.addEventListener("click", async function (e) {
  var b = e.target.closest("[data-fp]");
  if (!b) return;
  var a = b.dataset.fp;
  if (a === "lista") {
    go({ name: "partidos", t: b.dataset.t });
    return;
  }
  if (a === "temp") {
    S.view.temp = b.dataset.v;
    stay();
    return;
  }
  if (a === "nuevo") {
    S.view.nuevo = true;
    stay();
    return;
  }
  if (a === "nuevoNo") {
    S.view.nuevo = false;
    stay();
    return;
  }
  if (a === "todas") {
    S.view.fichasTodas = true;
    stay();
    return;
  }
  if (a === "comentar") {
    S.view.comentar = true;
    stay();
    setTimeout(function () {
      var t = document.getElementById("fp-com");
      if (t) t.focus();
    }, 50);
    return;
  }
  if (a === "comentarNo") {
    S.view.comentar = false;
    stay();
    return;
  }
  if (a === "reabrir") {
    S.view.reabrir = true;
    S.view.f = null;
    stay();
    return;
  }
  if (a === "anadir" || a === "quitar" || a === "nota") {
    leerFicha();
    var f = S.view.f;
    if (a === "anadir")
      f[b.dataset.l].push(
        b.dataset.l === "cambios"
          ? { eq: "rival" }
          : b.dataset.l === "goles"
            ? { lado: "favor" }
            : {},
      );
    else if (a === "quitar") f[b.dataset.l].splice(+b.dataset.i, 1);
    else {
      var o = f.fases[b.dataset.k] || {};
      o.n = o.n === +b.dataset.n ? null : +b.dataset.n;
      f.fases[b.dataset.k] = o;
    }
    stay();
    return;
  }
  b.disabled = true;
  try {
    if (a === "crear") {
      var rs = v("nf-r"),
        r = (rs === "__nuevo__" ? v("nf-r-n") : rs).trim(),
        fe = v("nf-f");
      if (!r || !fe) {
        toast("Pon el rival y la fecha.");
        b.disabled = false;
        return;
      }
      var tid = b.dataset.t,
        id = tid + "_" + fe + "_" + Math.random().toString(36).slice(2, 6);
      var d = {
        equipo: tid,
        fecha: fe,
        hora: v("nf-h"),
        rival: r,
        local: v("nf-l") === "1",
        campo: v("nf-c").trim(),
        tipo: v("nf-t"),
        jornada: v("nf-j").trim(),
        dur: durPartido(team(tid)),
        creado: Date.now(),
      };
      await S.db.doc("partidos/" + id).set(d);
      S.partidos[id] = Object.assign({ id: id }, d);
      toast("Partido creado");
      go({ name: "partido", id: id });
    } else if (a === "guardar" || a === "cerrar") {
      leerFicha();
      var p = S.view.pd,
        f2 = S.view.f,
        prev = fichaDe(p.id);
      if (!p.rival || !p.fecha) {
        toast("Falta el rival o la fecha.");
        b.disabled = false;
        return;
      }
      var pd = Object.assign({}, p);
      delete pd.id;
      pd.actualizado = Date.now();
      await S.db.doc("partidos/" + p.id).set(pd);
      S.partidos[p.id] = Object.assign({ id: p.id }, pd);
      var cerrar = a === "cerrar" || (prev && prev.estado === "cerrada");
      f2.partido = {
        rival: pd.rival,
        fecha: pd.fecha,
        hora: pd.hora || "",
        campo: pd.campo || "",
        tipo: pd.tipo || "Liga",
        local: !!pd.local,
        jornada: pd.jornada || "",
        gf: pd.gf == null ? null : pd.gf,
        gc: pd.gc == null ? null : pd.gc,
      };
      var fila = {
        club_id: CUENTA.club_id,
        partido_id: p.id,
        equipo: p.equipo,
        rival: rivalKey(p.rival),
        temporada: temporadaDe(p.fecha),
        fecha: p.fecha,
        data: f2,
        estado: cerrar ? "cerrada" : "borrador",
        autor: (prev && prev.autor) || ME.uid,
        autor_nombre: (prev && prev.autor_nombre) || CUENTA.nombre || "",
        cerrada_en: cerrar
          ? prev && prev.cerrada_en && a !== "cerrar"
            ? prev.cerrada_en
            : new Date().toISOString()
          : null,
        actualizado: new Date().toISOString(),
      };
      var r1 = await SB.from("fichas_partido").upsert(fila);
      if (r1.error) throw r1.error;
      S.fichas[p.id] = fila;
      var txt = (S.view.apunte || "").trim();
      if (txt || S.apuntes[p.id]) {
        var r2 = await SB.from("apuntes_privados").upsert({
          user_id: ME.uid,
          club_id: CUENTA.club_id,
          partido_id: p.id,
          texto: txt,
          actualizado: new Date().toISOString(),
        });
        if (r2.error) throw r2.error;
        S.apuntes[p.id] = txt;
      }
      if (cerrar) {
        S.view.reabrir = false;
        S.view.f = null;
        toast(
          a === "cerrar"
            ? "Ficha cerrada. Coordinación ya la puede ver completa."
            : "Ficha guardada",
        );
        render();
        window.scrollTo(0, 0);
      } else {
        toast("Borrador guardado");
        stay();
      }
    } else if (a === "enviarCom") {
      var texto = v("fp-com").trim();
      if (texto.length < 2) {
        toast("Escribe el comentario.");
        b.disabled = false;
        return;
      }
      var r3 = await SB.functions.invoke("comentar-ficha", {
        body: { club_id: CUENTA.club_id, partido_id: S.view.id, texto: texto },
      });
      if (r3.error)
        throw new Error((r3.data && r3.data.error) || "no se ha podido enviar el correo");
      S.view.comentar = false;
      toast("Correo enviado al entrenador");
      stay();
    }
  } catch (err) {
    toast("No se ha podido completar: " + ((err && err.message) || ""));
  }
  b.disabled = false;
});
/* Enlace directo a una ficha (el del correo de coordinación): #ficha=<club>/<partido> */
function fichaDelEnlace() {
  var coincidencia = /#ficha=([0-9a-f-]{36})\/([^&]+)/i.exec(location.hash || "");
  return coincidencia
    ? { club: coincidencia[1], partido: decodeURIComponent(coincidencia[2]) }
    : null;
}
function abreFichaEnlace() {
  var enlace = fichaDelEnlace();
  if (!enlace || !CUENTA || enlace.club !== CUENTA.club_id) return;
  history.replaceState(null, "", location.pathname + location.search);
  if (partidoDe(enlace.partido)) go({ name: "partido", id: enlace.partido });
  else toast("No encuentro esa ficha en este club.");
}
