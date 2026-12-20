"use strict";

/* ================= EVALUACIÓN INDIVIDUAL (0 a 10) =================
   Ficha de cada jugador de la plantilla con notas de 0 a 10 por aspecto y «No aplica».
   Dónde se guarda:
     · el entrenador → cuentas/<su id>/evaluaciones/<id>   (solo él y coordinación)
     · coordinación  → privado/evaluaciones/<id> y una copia de solo lectura
                        en la cuenta de cada entrenador del equipo. */
var EV_AREAS = [
  {
    id: "tec",
    nombre: "Técnica",
    aspectos: [
      ["tec_ctrl", "Control orientado"],
      ["tec_pc", "Pase corto"],
      ["tec_pl", "Pase largo y cambio de orientación"],
      ["tec_cond", "Conducción"],
      ["tec_reg", "Regate y 1 contra 1"],
      ["tec_tiro", "Tiro y finalización"],
      ["tec_lat", "Pierna no dominante y juego hacia los dos lados"],
    ],
  },
  {
    id: "cb",
    nombre: "Con balón",
    aspectos: [
      ["cb_perfil", "Perfil y orientación al recibir"],
      ["cb_mira", "Mira antes de recibir"],
      ["cb_dec", "Toma de decisiones"],
      ["cb_desm", "Desmarque y apoyos"],
      ["cb_3h", "Pared y tercer hombre"],
      ["cb_esp", "Amplitud y profundidad"],
    ],
  },
  {
    id: "sb",
    nombre: "Sin balón",
    aspectos: [
      ["sb_ptp", "Presión tras pérdida"],
      ["sb_repl", "Repliegue y posicionamiento defensivo"],
      ["sb_marc", "Marcaje y anticipación"],
      ["sb_1x1", "Duelo defensivo 1 contra 1"],
    ],
  },
  {
    id: "fis",
    nombre: "Física",
    aspectos: [
      ["fis_vel", "Velocidad y aceleración"],
      ["fis_res", "Resistencia"],
      ["fis_coord", "Coordinación y agilidad"],
      ["fis_fza", "Fuerza y salto (desde Infantil)"],
    ],
  },
  {
    id: "psi",
    nombre: "Psicológica",
    aspectos: [
      ["psi_conc", "Concentración"],
      ["psi_conf", "Confianza y gestión del error"],
      ["psi_comp", "Competitividad e intensidad"],
    ],
  },
  {
    id: "soc",
    nombre: "Social",
    aspectos: [
      ["soc_act", "Actitud y compromiso"],
      ["soc_comp", "Compañerismo y comunicación"],
      ["soc_resp", "Respeto"],
    ],
  },
  {
    id: "por",
    nombre: "Portero",
    gk: 1,
    aspectos: [
      ["por_bloc", "Blocaje y desvío"],
      ["por_sal", "Salidas y 1 contra 1"],
      ["por_pie", "Juego con el pie y saque"],
      ["por_col", "Colocación"],
    ],
  },
];
function evAreasFor(jugador) {
  return EV_AREAS.filter(function (area) {
    return !area.gk || (jugador && jugador.pt);
  });
}
S.evBy = {};
S.evSrc = {};
function evMean(valores) {
  var numeros = valores.filter(function (valor) {
    return typeof valor === "number";
  });
  return numeros.length
    ? numeros.reduce(function (suma, valor) {
        return suma + valor;
      }, 0) / numeros.length
    : null;
}
function evAreas(evaluacion, jugador) {
  return EV_AREAS.map(function (area) {
    return evaluacion && (!area.gk || !jugador || jugador.pt)
      ? evMean(
          area.aspectos.map(function (aspecto) {
            return evaluacion.notas ? evaluacion.notas[aspecto[0]] : null;
          }),
        )
      : null;
  });
}
function evOverall(evaluacion, jugador) {
  return evMean(evAreas(evaluacion, jugador));
}
function evPick(vals, jugador) {
  return EV_AREAS.map(function (area, indice) {
    return !area.gk || (jugador && jugador.pt) ? vals[indice] : undefined;
  }).filter(function (valor) {
    return valor !== undefined;
  });
}
function evFmt(numero) {
  return numero == null ? "–" : (Math.round(numero * 10) / 10).toFixed(1).replace(".", ",");
}
function evLabel(valor) {
  return valor === "na" ? "N/A" : typeof valor === "number" ? valor : "–";
}
function evFecha(texto) {
  if (!texto) return "Sin fecha";
  var meses = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"],
    partes = texto.split("-");
  return partes.length === 3 ? +partes[2] + " " + meses[+partes[1] - 1] + " " + partes[0] : texto;
}
function evMerge() {
  var todas = {},
    origen = {};
  Object.keys(S.evBy).forEach(function (ruta) {
    var grupo = S.evBy[ruta] || {};
    Object.keys(grupo).forEach(function (id) {
      var evaluacion = grupo[id],
        existente = todas[id];
      if (
        !existente ||
        (existente.copia && !evaluacion.copia) ||
        (!!existente.copia === !!evaluacion.copia && (evaluacion.act || 0) > (existente.act || 0))
      ) {
        todas[id] = evaluacion;
        origen[id] = ruta;
      }
    });
  });
  S.evals = todas;
  S.evSrc = origen;
}
function evalsOf(idEquipo, idJugador) {
  return Object.keys(S.evals || {})
    .map(function (clave) {
      return S.evals[clave];
    })
    .filter(function (evaluacion) {
      return evaluacion.t === idEquipo && evaluacion.j === idJugador;
    })
    .sort(function (a, b) {
      return (
        String(b.fecha || "").localeCompare(String(a.fecha || "")) ||
        (b.creado || 0) - (a.creado || 0)
      );
    });
}
function evWatch(ruta) {
  if (!S.db || SUBS[ruta]) return;
  SUBS[ruta] = S.db.collection(ruta).onSnapshot(
    function (snap) {
      var mapa = {};
      snap.docs.forEach(function (documento) {
        mapa[documento.id] = Object.assign({}, documento.data(), { id: documento.id });
      });
      S.evBy[ruta] = mapa;
      evMerge();
      if (S.ready && S.view.name !== "evaluar") softRender();
    },
    function () {},
  );
}
function evCanEdit(evaluacion) {
  if (S.readOnly) return false;
  if (!evaluacion) return true;
  if (ME.owner) return true;
  return !evaluacion.copia && S.evSrc[evaluacion.id] === "cuentas/" + ME.uid + "/evaluaciones";
}
async function evSave(evaluacion) {
  evaluacion = JSON.parse(JSON.stringify(evaluacion));
  evaluacion.act = Date.now();
  delete evaluacion.copia;
  if (!S.db) {
    (S.evBy.local = S.evBy.local || {})[evaluacion.id] = evaluacion;
    evMerge();
    saveLocal();
    return;
  }
  var origen = S.evSrc[evaluacion.id],
    path;
  if (
    origen &&
    origen.indexOf("cuentas/") === 0 &&
    ME.owner &&
    !(S.evals[evaluacion.id] || {}).copia
  )
    path = origen;
  else path = ME.owner ? "privado/evaluaciones" : "cuentas/" + ME.uid + "/evaluaciones";
  await S.db.collection(path).doc(evaluacion.id).set(evaluacion);
  (S.evBy[path] = S.evBy[path] || {})[evaluacion.id] = evaluacion;
  if (ME.owner && path === "privado/evaluaciones") {
    var entrenadores = coachesOf(evaluacion.t),
      copia = Object.assign({}, evaluacion, { copia: 1 });
    for (var i = 0; i < entrenadores.length; i++) {
      var rutaCopia = "cuentas/" + entrenadores[i] + "/evaluaciones";
      await S.db.collection(rutaCopia).doc(evaluacion.id).set(copia);
      (S.evBy[rutaCopia] = S.evBy[rutaCopia] || {})[evaluacion.id] = copia;
    }
  }
  evMerge();
}
async function evDelete(id) {
  if (!S.db) {
    if (S.evBy.local) delete S.evBy.local[id];
    evMerge();
    saveLocal();
    return;
  }
  var paths = Object.keys(S.evBy).filter(function (ruta) {
    return S.evBy[ruta] && S.evBy[ruta][id];
  });
  if (!ME.owner)
    paths = paths.filter(function (ruta) {
      return ruta === "cuentas/" + ME.uid + "/evaluaciones";
    });
  for (var i = 0; i < paths.length; i++) {
    await S.db.collection(paths[i]).doc(id).delete();
    delete S.evBy[paths[i]][id];
  }
  evMerge();
}
function evRadar(vals, prev, areas) {
  areas = areas || EV_AREAS;
  var numAreas = vals.length,
    centroX = 180,
    centroY = 140,
    radio = 96,
    trazos = "";
  function pt(i, valor) {
    var a = -Math.PI / 2 + (i * 2 * Math.PI) / numAreas,
      distancia = (radio * (valor || 0)) / 10;
    return [centroX + distancia * Math.cos(a), centroY + distancia * Math.sin(a)];
  }
  function poly(valores) {
    return valores
      .map(function (valor, i) {
        var punto = pt(i, valor);
        return punto[0].toFixed(1) + "," + punto[1].toFixed(1);
      })
      .join(" ");
  }
  [2, 4, 6, 8, 10].forEach(function (nivel) {
    trazos +=
      '<polygon points="' +
      poly(
        vals.map(function () {
          return nivel;
        }),
      ) +
      '" fill="none" stroke="rgba(14,27,61,' +
      (nivel === 10 ? 0.45 : 0.18) +
      ')" stroke-width="1"/>';
  });
  vals.forEach(function (_, i) {
    var punto = pt(i, 10);
    trazos +=
      '<line x1="' +
      centroX +
      '" y1="' +
      centroY +
      '" x2="' +
      punto[0].toFixed(1) +
      '" y2="' +
      punto[1].toFixed(1) +
      '" stroke="rgba(14,27,61,.18)"/>';
  });
  if (
    prev &&
    prev.some(function (valor) {
      return valor != null;
    })
  )
    trazos +=
      '<polygon points="' +
      poly(prev) +
      '" fill="none" stroke="var(--navy)" stroke-width="1.5" stroke-dasharray="5 4"/>';
  trazos +=
    '<polygon points="' +
    poly(vals) +
    '" fill="var(--gold)" fill-opacity=".55" stroke="var(--gold-deep)" stroke-width="2.5" stroke-linejoin="round"/>';
  vals.forEach(function (valor, i) {
    if (valor != null) {
      var punto = pt(i, valor);
      trazos +=
        '<circle cx="' +
        punto[0].toFixed(1) +
        '" cy="' +
        punto[1].toFixed(1) +
        '" r="3.5" fill="var(--gold-deep)"/>';
    }
    var a = -Math.PI / 2 + (i * 2 * Math.PI) / numAreas,
      coseno = Math.cos(a),
      seno = Math.sin(a);
    var etiquetaX = centroX + (radio + 14) * coseno,
      etiquetaY = centroY + (radio + 14) * seno + (seno < -0.5 ? -14 : seno > 0.5 ? 14 : -2);
    var anchor = coseno > 0.3 ? "start" : coseno < -0.3 ? "end" : "middle";
    trazos +=
      '<text x="' +
      etiquetaX.toFixed(1) +
      '" y="' +
      etiquetaY.toFixed(1) +
      '" text-anchor="' +
      anchor +
      '" font-size="13" font-weight="600" fill="var(--muted)">' +
      esc(areas[i].nombre) +
      "</text>";
    trazos +=
      '<text x="' +
      etiquetaX.toFixed(1) +
      '" y="' +
      (etiquetaY + 16).toFixed(1) +
      '" text-anchor="' +
      anchor +
      '" font-size="16" font-weight="700" fill="var(--ink)">' +
      evFmt(valor) +
      "</text>";
  });
  return (
    '<svg class="radar" viewBox="0 0 360 290" role="img" aria-label="Perfil por áreas: ' +
    esc(
      areas
        .map(function (a, i) {
          return a.nombre + " " + evFmt(vals[i]);
        })
        .join(", "),
    ) +
    '">' +
    trazos +
    "</svg>"
  );
}
function evBars(vals) {
  return (
    '<span class="pbars" aria-hidden="true">' +
    vals
      .map(function (valor) {
        return valor == null
          ? '<i class="nil"></i>'
          : '<i style="height:' + Math.max(2, Math.round(valor * 3)) + 'px"></i>';
      })
      .join("") +
    "</span>"
  );
}
function evPlayer(idEquipo, idJugador) {
  return plantilla(idEquipo).filter(function (jugador) {
    return jugador.id === idJugador;
  })[0];
}

/* Tarjeta en la pantalla del equipo */
function evCard(equipo) {
  var jugadores = plantilla(equipo.id);
  var html =
    '<details class="card ev" style="margin-top:14px"' +
    keepD("ev-" + equipo.id) +
    '><summary><b style="font:600 18px/1 var(--display)">Evaluación individual (0 a 10)</b> <span class="note">' +
    jugadores.filter(function (jugador) {
      return evalsOf(equipo.id, jugador.id).length;
    }).length +
    " de " +
    jugadores.length +
    " evaluados</span></summary>";
  if (!jugadores.length)
    return html + '<p class="note">Añade primero la plantilla del equipo.</p></details>';
  html +=
    '<ul class="plist">' +
    jugadores
      .slice()
      .sort(function (a, b) {
        return (+a.d || 999) - (+b.d || 999) || String(a.n).localeCompare(String(b.n), "es");
      })
      .map(function (jugador) {
        var evaluacion = evalsOf(equipo.id, jugador.id)[0];
        return (
          '<li><button type="button" class="prow" data-ev="ver" data-t="' +
          equipo.id +
          '" data-j="' +
          esc(jugador.id) +
          '"><span class="pnum">' +
          esc(jugador.d || "–") +
          '</span><span><span class="pname">' +
          esc(jugador.n) +
          '</span><span class="psub">' +
          (jugador.pt ? "Portero · " : "") +
          (evaluacion ? "Última: " + evFecha(evaluacion.fecha) : "Sin evaluar") +
          "</span></span>" +
          evBars(evPick(evAreas(evaluacion, jugador), jugador)) +
          '<span class="pavg">' +
          evFmt(evOverall(evaluacion, jugador)) +
          "</span></button></li>"
        );
      })
      .join("") +
    "</ul>";
  html +=
    '<div class="row"><button type="button" class="btn ghost small" data-ev="tabla" data-t="' +
    equipo.id +
    '">Tabla del equipo</button></div>';
  return html + "</details>";
}

/* Ficha del jugador */
function vEvJugador() {
  var vista = S.view,
    equipo = team(vista.t),
    jugador = evPlayer(vista.t, vista.j);
  if (!equipo || !jugador) {
    S.view = { name: "home" };
    return vHome();
  }
  var evaluaciones = evalsOf(vista.t, vista.j),
    evaluacion =
      evaluaciones.filter(function (cadaEvaluacion) {
        return cadaEvaluacion.id === vista.evId;
      })[0] || evaluaciones[0];
  var prev = evaluacion ? evaluaciones[evaluaciones.indexOf(evaluacion) + 1] : null,
    areas = evAreasFor(jugador),
    mediasActuales = evPick(evAreas(evaluacion, jugador), jugador),
    mediasAnteriores = prev ? evPick(evAreas(prev, jugador), jugador) : null;
  var html =
    '<div class="subbar"><div class="inner"><button type="button" data-ev="volver">‹ Volver</button><span class="ttl">' +
    esc(equipo.n) +
    ' · Evaluación</span></div></div><main class="inner ev"><div class="evgrid"><div>';
  html +=
    '<section class="cromo"><div class="cromo-top">' +
    (jugador.d
      ? '<span class="dorsal" aria-label="Dorsal ' +
        esc(jugador.d) +
        '">' +
        esc(jugador.d) +
        "</span>"
      : "") +
    '<div class="cromo-id"><h2>' +
    esc(jugador.n) +
    "</h2><p>" +
    esc([equipo.n, jugador.pt ? "Portero" : ""].filter(Boolean).join(" · ")) +
    '</p></div><div class="media"><b>' +
    evFmt(evOverall(evaluacion, jugador)) +
    "</b><span>Media</span></div></div>";
  html += evRadar(mediasActuales, mediasAnteriores, areas);
  if (evaluacion)
    html +=
      '<div class="legend"><span><i></i>' +
      evFecha(evaluacion.fecha) +
      "</span>" +
      (prev ? '<span><i class="prev"></i>' + evFecha(prev.fecha) + "</span>" : "") +
      "</div>";
  html += "</section>";
  if (!S.readOnly)
    html +=
      '<div class="row" style="margin:14px 0"><button type="button" class="btn" data-ev="nueva">Nueva evaluación</button></div>';
  html += "</div><div>";
  if (!evaluacion)
    html +=
      '<div class="empty" style="margin-top:0"><strong>Sin evaluaciones todavía</strong>Crea la primera para ver su perfil por áreas.</div>';
  else {
    html += '<section class="card"><h3 class="evh">Áreas</h3>';
    areas.forEach(function (area, indice) {
      var diferencia =
        mediasAnteriores && mediasActuales[indice] != null && mediasAnteriores[indice] != null
          ? mediasActuales[indice] - mediasAnteriores[indice]
          : null;
      var textoDiferencia =
        diferencia == null
          ? ""
          : Math.abs(diferencia) < 0.05
            ? "="
            : (diferencia > 0 ? "+" : "−") + evFmt(Math.abs(diferencia));
      html +=
        '<div class="abar"><span class="nm">' +
        esc(area.nombre) +
        '</span><span class="track"><i style="width:' +
        (mediasActuales[indice] || 0) * 10 +
        '%"></i></span><span class="v">' +
        evFmt(mediasActuales[indice]) +
        '</span><span class="d">' +
        textoDiferencia +
        "</span></div>";
    });
    areas.forEach(function (area) {
      html +=
        '<details class="evd"><summary>' +
        esc(area.nombre) +
        " al detalle <span>" +
        area.aspectos.length +
        " aspectos</span></summary>" +
        area.aspectos
          .map(function (aspecto) {
            var nota = evaluacion.notas ? evaluacion.notas[aspecto[0]] : null;
            return (
              '<div class="asprow"><span>' +
              esc(aspecto[1]) +
              '</span><span class="track"><i style="width:' +
              (typeof nota === "number" ? nota : 0) * 10 +
              '%"></i></span><b>' +
              evLabel(nota) +
              "</b></div>"
            );
          })
          .join("") +
        '<div style="height:10px"></div></details>';
    });
    html += "</section>";
    if (evaluacion.fortalezas || evaluacion.mejorar || evaluacion.objetivo)
      html +=
        '<section class="card obs" style="margin-top:14px"><h3 class="evh">Observaciones</h3>' +
        (evaluacion.fortalezas
          ? "<p><b>Puntos fuertes</b>" + esc(evaluacion.fortalezas) + "</p>"
          : "") +
        (evaluacion.mejorar ? "<p><b>A mejorar</b>" + esc(evaluacion.mejorar) + "</p>" : "") +
        (evaluacion.objetivo ? "<p><b>Objetivo</b>" + esc(evaluacion.objetivo) + "</p>" : "") +
        "</section>";
    html +=
      '<section class="card" style="margin-top:14px"><h3 class="evh">Evaluaciones guardadas</h3><ul class="hist">' +
      evaluaciones
        .map(function (cadaEvaluacion) {
          var editable = evCanEdit(cadaEvaluacion);
          return (
            '<li><button type="button" class="sel" data-ev="pick" data-id="' +
            esc(cadaEvaluacion.id) +
            '" aria-current="' +
            (cadaEvaluacion === evaluacion) +
            '">' +
            evFecha(cadaEvaluacion.fecha) +
            (cadaEvaluacion.autorN ? " · " + esc(cadaEvaluacion.autorN) : "") +
            '</button><span class="hv">' +
            evFmt(evOverall(cadaEvaluacion, jugador)) +
            "</span>" +
            (editable
              ? '<button type="button" class="linkbtn" data-ev="editar" data-id="' +
                esc(cadaEvaluacion.id) +
                '">Editar</button><button type="button" class="linkbtn danger" data-ev="borrar" data-id="' +
                esc(cadaEvaluacion.id) +
                '">' +
                (S.evConfirm === cadaEvaluacion.id ? "Confirmar" : "Eliminar") +
                "</button>"
              : "") +
            "</li>"
          );
        })
        .join("") +
      "</ul></section>";
  }
  return html + "</div></div></main>";
}

/* Formulario de evaluación */
function vEvaluar() {
  var datos = S.view.d,
    equipo = team(datos.t),
    jugador = evPlayer(datos.t, datos.j) || { n: "" };
  var html =
    '<div class="subbar"><div class="inner"><button type="button" data-ev="cancelar">‹ Cancelar</button><span class="ttl">' +
    esc(jugador.n) +
    '</span></div></div><main class="inner ev" style="padding-bottom:120px">';
  html +=
    '<div class="field" style="margin-top:16px;max-width:260px"><label for="ev-fecha">Fecha de la evaluación</label><input id="ev-fecha" type="date" data-evf="fecha" value="' +
    esc(datos.fecha) +
    '"></div>';
  html +=
    '<p class="note">' +
    (datos.prefill
      ? "Parte de las notas de su última evaluación: cambia solo lo que haya variado. "
      : "Toca una nota del 0 al 10. ") +
    "Lo que marques como «No aplica» o dejes sin valorar no cuenta en las medias.</p>";
  var medias = evAreas(datos, jugador);
  EV_AREAS.forEach(function (area, indice) {
    if (area.gk && !jugador.pt) return;
    html +=
      '<section class="area"><div class="area-head"><h3>' +
      esc(area.nombre) +
      '</h3><span data-area-mean="' +
      indice +
      '">' +
      evFmt(medias[indice]) +
      "</span></div>";
    area.aspectos.forEach(function (aspecto) {
      var nota = datos.notas[aspecto[0]],
        segs = "";
      for (var n = 0; n <= 10; n++)
        segs +=
          '<button type="button" role="radio" class="seg' +
          (typeof nota === "number" && n <= nota ? " on" : "") +
          (nota === n ? " cur" : "") +
          '" aria-checked="' +
          (nota === n) +
          '" aria-label="' +
          n +
          '" data-ev="nota" data-asp="' +
          aspecto[0] +
          '" data-n="' +
          n +
          '">' +
          n +
          "</button>";
      html +=
        '<div class="asp" data-asp-row="' +
        aspecto[0] +
        '"><div class="asp-head"><span class="asp-name">' +
        esc(aspecto[1]) +
        '</span><button type="button" class="na" data-ev="na" data-asp="' +
        aspecto[0] +
        '" aria-pressed="' +
        (nota === "na") +
        '">No aplica</button><span class="asp-val">' +
        evLabel(nota) +
        '</span></div><div class="segs" role="radiogroup" aria-label="' +
        esc(aspecto[1]) +
        '">' +
        segs +
        "</div></div>";
    });
    html += "</section>";
  });
  html +=
    '<div style="margin-top:24px;display:grid;gap:12px">' +
    '<div class="field"><label for="ev-fo">Puntos fuertes</label><textarea id="ev-fo" rows="3" data-evf="fortalezas">' +
    esc(datos.fortalezas) +
    "</textarea></div>" +
    '<div class="field"><label for="ev-me">A mejorar</label><textarea id="ev-me" rows="3" data-evf="mejorar">' +
    esc(datos.mejorar) +
    "</textarea></div>" +
    '<div class="field"><label for="ev-ob">Objetivo para el próximo periodo</label><textarea id="ev-ob" rows="3" data-evf="objetivo">' +
    esc(datos.objetivo) +
    "</textarea></div></div>";
  html +=
    '</main><div class="savebar"><div class="inner"><button type="button" class="btn navy" style="width:100%" data-ev="guardar"' +
    (S.evBusy ? " disabled" : "") +
    ">Guardar evaluación</button></div></div>";
  return html;
}
function evPaintRow(aspecto) {
  var datos = S.view.d,
    fila = document.querySelector('[data-asp-row="' + aspecto + '"]');
  if (!fila) return render();
  var nota = datos.notas[aspecto];
  fila.querySelectorAll(".seg").forEach(function (boton) {
    var numero = +boton.dataset.n;
    boton.classList.toggle("on", typeof nota === "number" && numero <= nota);
    boton.classList.toggle("cur", nota === numero);
    boton.setAttribute("aria-checked", String(nota === numero));
  });
  fila.querySelector(".na").setAttribute("aria-pressed", String(nota === "na"));
  fila.querySelector(".asp-val").textContent = evLabel(nota);
  var medias = evAreas(datos, evPlayer(datos.t, datos.j));
  document.querySelectorAll("[data-area-mean]").forEach(function (elemento) {
    elemento.textContent = evFmt(medias[+elemento.dataset.areaMean]);
  });
}

/* Tabla del equipo */
function vEvTabla() {
  var equipo = team(S.view.t);
  if (!equipo) {
    S.view = { name: "home" };
    return vHome();
  }
  var rows = plantilla(equipo.id)
    .map(function (jugador) {
      var evaluacion = evalsOf(equipo.id, jugador.id)[0];
      return { j: jugador, am: evAreas(evaluacion, jugador), ov: evOverall(evaluacion, jugador) };
    })
    .filter(function (fila) {
      return fila.ov != null;
    })
    .sort(function (a, b) {
      return b.ov - a.ov;
    });
  var html =
    '<div class="subbar"><div class="inner"><button type="button" data-ev="volverHome">‹ Volver</button><span class="ttl">' +
    esc(equipo.n) +
    ' · Tabla del equipo</span></div></div><main class="inner ev">';
  if (!rows.length)
    return (
      html +
      '<div class="empty"><strong>Aún no hay nada que comparar</strong>Cuando evalúes a los jugadores, aquí verás la tabla del equipo con la media de cada área.</div></main>'
    );
  html +=
    '<div class="scroll evt"><table><thead><tr><th scope="col">Jugador</th>' +
    EV_AREAS.map(function (a) {
      return (
        '<th scope="col"><abbr title="' +
        esc(a.nombre) +
        '" style="text-decoration:none">' +
        esc(a.nombre.slice(0, 3)) +
        ".</abbr></th>"
      );
    }).join("") +
    '<th scope="col">Media</th></tr></thead><tbody>';
  rows.forEach(function (fila) {
    html +=
      "<tr><td><small>" +
      esc(fila.j.d || "") +
      "</small>" +
      esc(fila.j.n) +
      "</td>" +
      fila.am
        .map(function (valor) {
          return "<td>" + evFmt(valor) + "</td>";
        })
        .join("") +
      "<td>" +
      evFmt(fila.ov) +
      "</td></tr>";
  });
  html +=
    "</tbody><tfoot><tr><td>Media del equipo</td>" +
    EV_AREAS.map(function (_, i) {
      return (
        "<td>" +
        evFmt(
          evMean(
            rows.map(function (fila) {
              return fila.am[i];
            }),
          ),
        ) +
        "</td>"
      );
    }).join("") +
    "<td>" +
    evFmt(
      evMean(
        rows.map(function (fila) {
          return fila.ov;
        }),
      ),
    ) +
    "</td></tr></tfoot></table></div>";
  return (
    html +
    '<p class="note">Se usa la última evaluación de cada jugador, ordenados de mayor a menor media.</p></main>'
  );
}

/* Pegar la plantilla de una vez */
function evParseLista(texto) {
  var jugadores = [];
  String(texto || "")
    .split(/\r?\n/)
    .forEach(function (linea) {
      linea = linea.replace(/^\s*[-•*·]\s*/, "").trim();
      if (!linea) return;
      if (/^=|====|plantillas para pegar|copia el bloque/i.test(linea) || linea.length > 70) return;
      var esPortero = /\b(portero|portera|guardameta|POR)\b|\((P|POR)\)/i.test(linea);
      linea = linea
        .replace(/[,;(\-–]*\s*\b(portero|portera|guardameta)\b\s*\)?/gi, " ")
        .replace(/\((P|POR)\)/gi, " ");
      var coincidencia = linea.match(/^\s*(\d{1,2})\s*[.)\-–:\t ]\s*(.+)$/),
        dorsal = "",
        nombre = linea;
      if (coincidencia) {
        dorsal = coincidencia[1];
        nombre = coincidencia[2];
      } else {
        var coincidenciaFinal = linea.match(/^(.+?)[\t ,;]+(\d{1,2})\s*$/);
        if (coincidenciaFinal) {
          nombre = coincidenciaFinal[1];
          dorsal = coincidenciaFinal[2];
        }
      }
      nombre = nombre
        .replace(/[\t,;]+/g, " ")
        .replace(/\s+/g, " ")
        .trim();
      if (nombre.length < 2 || /^(dorsal|nombre|jugador)/i.test(nombre)) return;
      jugadores.push({ n: nombre, d: dorsal, pt: esPortero });
    });
  return jugadores;
}
function evNorm(texto) {
  return String(texto || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}
function pasteHtml(texto) {
  if (S.readOnly) return "";
  return (
    '<details class="paste" style="margin-top:12px"' +
    keepD("pp-" + texto.id) +
    '><summary class="btn ghost small" style="display:inline-flex">Pegar la lista completa</summary>' +
    '<div class="field" style="margin-top:10px"><label for="pl-' +
    texto.id +
    '">Un jugador por línea: dorsal y nombre. Si es portero, añade «portero» al final.</label><textarea id="pl-' +
    texto.id +
    '" rows="8" placeholder="1 Nombre Apellido Apellido portero&#10;2 Nombre Apellido Apellido&#10;Nombre sin dorsal"></textarea></div>' +
    '<p class="note">Los que ya estén en la plantilla (mismo nombre) se actualizan; los nuevos se añaden. No se quita a nadie.</p>' +
    '<button type="button" class="btn small" data-ev="pegar" data-t="' +
    texto.id +
    '">Añadir a la plantilla</button></details>'
  );
}

app.addEventListener("click", async function (ev) {
  var b = ev.target.closest("[data-ev]");
  if (!b) return;
  var k = b.dataset.ev,
    v = S.view;
  if (k === "ver") {
    go({ name: "evjug", t: b.dataset.t, j: b.dataset.j });
  } else if (k === "tabla") {
    go({ name: "evtabla", t: b.dataset.t });
  } else if (k === "volver" || k === "volverHome") {
    go({ name: "home" });
  } else if (k === "pick") {
    v.evId = b.dataset.id;
    stay();
  } else if (k === "nueva" || k === "editar") {
    var base, d;
    if (k === "editar") {
      base = S.evals[b.dataset.id];
      d = JSON.parse(JSON.stringify(base));
      delete d.copia;
    } else {
      base = evalsOf(v.t, v.j)[0];
      d = {
        id: "ev-" + uid(),
        t: v.t,
        j: v.j,
        fecha: today(),
        notas: base ? JSON.parse(JSON.stringify(base.notas || {})) : {},
        fortalezas: "",
        mejorar: "",
        objetivo: "",
        creado: Date.now(),
        prefill: !!base,
      };
    }
    S.evBack = { t: v.t, j: v.j };
    go({ name: "evaluar", d: d });
  } else if (k === "cancelar") {
    go({ name: "evjug", t: S.evBack.t, j: S.evBack.j });
  } else if (k === "nota") {
    v.d.notas[b.dataset.asp] = +b.dataset.n;
    evPaintRow(b.dataset.asp);
  } else if (k === "na") {
    var a = b.dataset.asp;
    if (v.d.notas[a] === "na") delete v.d.notas[a];
    else v.d.notas[a] = "na";
    evPaintRow(a);
  } else if (k === "guardar") {
    var e = Object.assign({}, v.d);
    delete e.prefill;
    if (!e.fecha) {
      toast("Pon la fecha de la evaluación.");
      return;
    }
    e.autor = e.autor || ME.uid || "";
    e.autorN =
      e.autorN ||
      (ME.owner
        ? "Coordinación"
        : (typeof CUENTA !== "undefined" && CUENTA && CUENTA.nombre) || S.names[ME.uid] || "");
    S.evBusy = true;
    stay();
    try {
      await evSave(e);
      S.evBusy = false;
      toast("Evaluación guardada");
      go({ name: "evjug", t: e.t, j: e.j, evId: e.id });
    } catch (err) {
      S.evBusy = false;
      stay();
      toast(
        err && err.code === "invalid_argument"
          ? "Tu acceso es de solo lectura: no se ha guardado."
          : "No se ha podido guardar. Comprueba la conexión.",
      );
    }
  } else if (k === "borrar") {
    var id = b.dataset.id;
    if (S.evConfirm !== id) {
      S.evConfirm = id;
      stay();
      return;
    }
    S.evConfirm = null;
    try {
      await evDelete(id);
      if (v.evId === id) v.evId = null;
      stay();
      toast("Evaluación eliminada");
    } catch (err) {
      toast("No se ha podido eliminar.");
    }
  } else if (k === "pegar") {
    var tid = b.dataset.t,
      ta = document.getElementById("pl-" + tid),
      lista = evParseLista(ta && ta.value);
    if (!lista.length) {
      toast("No he encontrado jugadores en el texto.");
      return;
    }
    var nuevos = 0,
      cambiados = 0;
    editRoster(tid, function (l) {
      lista.forEach(function (x) {
        var o = l.filter(function (j) {
          return evNorm(j.n) === evNorm(x.n);
        })[0];
        if (o) {
          if (x.d && o.d !== x.d) {
            o.d = x.d;
            cambiados++;
          }
          if (x.pt && !o.pt) {
            o.pt = true;
            cambiados++;
          }
        } else {
          l.push({ id: "j-" + tid + "-" + uid(), n: x.n, d: x.d, pt: x.pt });
          nuevos++;
        }
      });
      return l;
    });
    S.keepD = S.keepD || {};
    S.keepD["pp-" + tid] = false;
    S.keepD["pl-" + tid] = true;
    stay();
    await saveRoster();
    toast(
      (nuevos === 1 ? "1 jugador añadido" : nuevos + " jugadores añadidos") +
        (cambiados
          ? " y " + (cambiados === 1 ? "1 dato actualizado" : cambiados + " datos actualizados")
          : ""),
    );
  }
});
app.addEventListener("input", function (ev) {
  var t = ev.target;
  if (!t.dataset || !t.dataset.evf || S.view.name !== "evaluar") return;
  S.view.d[t.dataset.evf] = t.value;
});
function keepD(clave) {
  S.keepD = S.keepD || {};
  return ' data-keep="' + clave + '"' + (S.keepD[clave] ? " open" : "");
}
app.addEventListener(
  "toggle",
  function (ev) {
    var t = ev.target;
    if (t.dataset && t.dataset.keep) {
      S.keepD = S.keepD || {};
      S.keepD[t.dataset.keep] = t.open;
    }
  },
  true,
);
