"use strict";

/* ================= VISTAS ================= */
function band() {
  return (
    '<header class="band"><div class="inner">' +
    (SB
      ? '<img src="favicon.svg" alt="" width="44" height="44" style="border-radius:11px;flex:none">'
      : "") +
    '<h1 style="margin-right:auto">' +
    (SB ? "Metodix" : "Sesiones Cimadevilla") +
    '<small>Borradores, revisión y valoración</small></h1><span class="club">' +
    (SB && CUENTA && CUENTA.escudo
      ? '<img src="' +
        CUENTA.escudo +
        '" alt="" style="width:34px;height:34px;object-fit:contain;vertical-align:middle;margin-right:8px">'
      : "") +
    esc(S.clubName || "Cimadevilla CF") +
    " · 26/27" +
    (SB
      ? ' <button type="button" class="um-av" data-um="abrir" aria-label="Mi cuenta" title="Mi cuenta" style="margin-left:10px">' +
        esc(iniciales(CUENTA && CUENTA.nombre)) +
        "</button>"
      : "") +
    "</span></div></header>" +
    '<nav class="roles" aria-label="Quién eres"><div class="inner"><div class="chips" role="group">' +
    (SB && CUENTA && CUENTA.admin
      ? '<button type="button" class="chip coord" data-act="role" data-r="admin" aria-pressed="' +
        (S.role === "admin") +
        '">Metodix</button>'
      : "") +
    (ME.owner
      ? '<button type="button" class="chip coord" data-act="role" data-r="coord" aria-pressed="' +
        (S.role === "coord") +
        '">Coordinación</button>'
      : "") +
    myTeams()
      .map(function (equipo) {
        return (
          '<button type="button" class="chip" data-act="role" data-r="' +
          equipo.id +
          '" aria-pressed="' +
          (S.role === equipo.id) +
          '">' +
          esc(equipo.n) +
          "</button>"
        );
      })
      .join("") +
    "</div></div></nav>"
  );
}
function weekNav() {
  var fin = addDays(S.week, 6);
  return (
    '<div class="weeknav"><button type="button" class="btn ghost small" data-act="wk" data-d="-7" aria-label="Semana anterior">‹ Anterior</button><b>Semana del ' +
    fdate(S.week, "short") +
    " al " +
    fdate(fin, "short") +
    '</b><button type="button" class="btn ghost small" data-act="wk" data-d="7" aria-label="Semana siguiente">Siguiente ›</button></div>'
  );
}
function vHome() {
  var html = band() + '<main class="inner">';
  if (!ME.owner && !myTeams().length) return html + vAcceso() + "</main>";
  if (!S.role) {
    html += ME.owner
      ? '<div class="empty"><strong>¿Qué quieres ver?</strong>Elige arriba un equipo, o Coordinación para ver todos los equipos y dar acceso a los entrenadores.</div>'
      : '<div class="empty"><strong>Elige tu equipo</strong>Pulsa arriba en tu equipo para ver los borradores de tus sesiones.</div>';
    html +=
      '<p class="note">Esta plataforma es privada del club. Lee de gestionaclub solo lo necesario y no escribe nada en ella.</p>';
    return html + "</main>";
  }
  if (S.role === "admin") return html + vAdmin() + "</main>";
  if (S.role === "coord") return html + vCoord() + "</main>";
  var equipo = team(S.role);
  html += weekNav();
  var days = teamDays(equipo),
    list = weekDates(equipo.id, S.week);
  if (sinPlan()) {
    html +=
      '<div class="section-h"><h2>' +
      esc(equipo.n) +
      "</h2><span>" +
      ETAPAS[equipo.e] +
      "</span></div>";
    var dias = daysOn(equipo, S.week),
      fechas = [];
    for (var i = 0; i < 7; i++) {
      var fechaDia = addDays(S.week, i);
      if (dias.indexOf(pdate(fechaDia).getDay()) >= 0) fechas.push(fechaDia);
    }
    if (fechas.length)
      html +=
        '<ul class="list">' +
        fechas
          .map(function (fecha) {
            return (
              '<li><div class="item" style="cursor:default"><span class="date">' +
              fdate(fecha, "day") +
              "<small>" +
              fdate(fecha, "mon") +
              '</small></span><span><span class="iname">' +
              esc(DOW[pdate(fecha).getDay()]) +
              ' · Entrenamiento</span><span class="isub">' +
              esc(
                [equipo.hora ? "De " + equipo.hora.replace("-", " a ") : "", equipo.lugar]
                  .filter(Boolean)
                  .join(" · ") || "Sin planificación de sesiones",
              ) +
              "</span></span><span></span></div></li>"
            );
          })
          .join("") +
        "</ul>";
    else
      html +=
        '<div class="empty"><strong>Faltan los días de entrenamiento</strong>Coordinación puede añadirlos en «Días de entrenamiento».</div>';
    html +=
      vPartidosEquipo(equipo) +
      rosterHtml(equipo) +
      evCard(equipo) +
      vPartidosAcceso(equipo) +
      vPropTeam(equipo);
    return html + "</main>";
  }
  if (!days.length && !list.length) {
    html +=
      '<div class="empty"><strong>Faltan los días de entrenamiento</strong>Este equipo todavía no tiene días configurados. Coordinación puede añadirlos, o crea una sesión para un día concreto.</div>';
  }
  html +=
    '<div class="section-h"><h2>' +
    esc(equipo.n) +
    "</h2><span>" +
    ETAPAS[equipo.e] +
    "</span></div>" +
    (equipo.hora || equipo.lugar
      ? '<p class="note" style="margin:-4px 0 10px">' +
        esc(
          [equipo.hora ? "De " + equipo.hora.replace("-", " a ") : "", equipo.lugar]
            .filter(Boolean)
            .join(" · "),
        ) +
        "</p>"
      : "");
  if (list.length) {
    html +=
      '<ul class="list">' +
      list
        .map(function (fecha) {
          var sesion = sessionFor(equipo.id, fecha),
            meso = MESOS.find(function (x) {
              return x.id === sesion.meso;
            });
          return (
            '<li><button type="button" class="item" data-act="open" data-t="' +
            equipo.id +
            '" data-f="' +
            fecha +
            '"><span class="date">' +
            fdate(fecha, "day") +
            "<small>" +
            fdate(fecha, "mon") +
            "</small></span>" +
            '<span><span class="iname">' +
            esc(DOW[pdate(fecha).getDay()]) +
            " · " +
            esc(TIPOS[sesion.tipo || "media"]) +
            " · " +
            esc(PR[sesion.pr]) +
            '</span><span class="isub">Mesociclo ' +
            esc(sesion.meso) +
            (sesion.paron ? " (parón: se mantiene el último principio)" : "") +
            " · " +
            sesion.tareas.length +
            " ejercicios · " +
            sesion.tareas.reduce(function (acumulado, x) {
              return acumulado + (+x.dur || 0);
            }, 0) +
            ' min</span><span class="tags">' +
            statusPills(sesion) +
            '</span></span><span aria-hidden="true">›</span></button></li>'
          );
        })
        .join("") +
      "</ul>";
  }
  html += vPartidosEquipo(equipo);
  html += rosterHtml(equipo);
  html += evCard(equipo);
  html += vPartidosAcceso(equipo);
  html += vPropTeam(equipo);
  if (!S.readOnly)
    html +=
      '<div class="card" style="margin-top:14px"><div class="row"><div class="field" style="flex:1;min-width:180px"><label for="nd">Sesión para otro día</label><input id="nd" type="date" value="' +
      esc(addDays(S.week, 0)) +
      '"></div><button type="button" class="btn ghost" data-act="newDay" data-t="' +
      equipo.id +
      '" style="align-self:end">Crear borrador</button></div></div>';
  return html + "</main>";
}
function slotName(hueco) {
  return SLOTS[hueco] || SLOTS_OLD[hueco] || "Ejercicio";
}
function vSession() {
  var sesion = S.view.s;
  if (!sesion) return vHome();
  var equipo = team(sesion.equipo),
    editable = !S.readOnly;
  var html =
    '<div class="subbar"><div class="inner"><button type="button" data-act="home">‹ Volver</button><span class="ttl">' +
    esc(equipo.n) +
    " · " +
    fdate(sesion.fecha, "short") +
    '</span></div></div><main class="inner">';
  html +=
    '<div class="shead"><h2>' +
    esc(fdate(sesion.fecha)) +
    '</h2><p class="note" style="margin:0">' +
    esc(equipo.n) +
    (equipo.hora ? " · " + esc(equipo.hora.replace("-", " a ")) : "") +
    (equipo.lugar ? " · " + esc(equipo.lugar) : "") +
    " · Mesociclo " +
    esc(sesion.meso) +
    " · " +
    esc(PR[sesion.pr]) +
    (sesion.prTarea && sesion.prTarea !== sesion.pr
      ? " (tarea principal: " + esc(PR[sesion.prTarea]) + ")"
      : "") +
    " · " +
    sesion.tareas.reduce(function (acumulado, tarea) {
      return acumulado + (+tarea.dur || 0);
    }, 0) +
    ' minutos</p><div class="tags">' +
    statusPills(sesion) +
    "</div></div>";
  html +=
    '<div class="card" style="margin-top:12px;display:grid;gap:10px"><div><b style="font:600 14px/1 var(--display);text-transform:uppercase;letter-spacing:.05em;color:var(--muted)">Tipo de sesión</b><div class="chips" style="padding:8px 0 0" role="group" aria-label="Tipo de sesión">' +
    Object.keys(TIPOS)
      .map(function (clave) {
        return (
          '<button type="button" class="chip" data-act="tipo" data-v="' +
          clave +
          '" aria-pressed="' +
          ((sesion.tipo || "media") === clave) +
          '"' +
          (sesion.estado === "confirmada" || !editable ? " disabled" : "") +
          ">" +
          TIPOS[clave] +
          "</button>"
        );
      })
      .join("") +
    '</div><p class="note" style="margin:6px 0 0">' +
    esc(TIPO_TXT[sesion.tipo || "media"]) +
    "</p></div>" +
    ((sesion.objs || []).length
      ? '<div><b style="font:600 14px/1 var(--display);text-transform:uppercase;letter-spacing:.05em;color:var(--muted)">Objetivos de la sesión</b><ol style="margin:6px 0 0;padding-left:20px">' +
        sesion.objs
          .map(function (objetivo) {
            return "<li>" + esc(objetivo) + "</li>";
          })
          .join("") +
        "</ol></div>"
      : "") +
    "</div>";
  html += asisHtml(sesion, editable);
  if (sesion.estado !== "confirmada")
    html +=
      '<p class="banner">Este es el borrador propuesto para tu sesión. Revisa cada ejercicio: acéptalo, cámbialo por otro del banco, edítalo o quítalo. Cuando lo tengas, confirma la sesión antes del entrenamiento.</p>';
  else
    html +=
      '<p class="banner">Sesión confirmada. Descarga la chuleta en PDF con el botón de abajo para llevarla al campo.' +
      (sesion.fecha <= today()
        ? " Después del entrenamiento, valora cada ejercicio de 1 a 5."
        : "") +
      "</p>";
  html +=
    '<div class="tasks">' +
    sesion.tareas
      .map(function (tarea, i) {
        return taskCard(sesion, tarea, i, editable);
      })
      .join("") +
    "</div>";
  html +=
    '<div class="card" style="margin-top:14px"><div class="field" style="margin:0"><label for="obs">Observaciones de la sesión</label><textarea id="obs" data-obs="1" rows="3" placeholder="Notas del entrenador: qué ha funcionado, qué cambiar, incidencias…"' +
    (editable ? "" : " disabled") +
    ">" +
    esc(sesion.obs || "") +
    '</textarea><p class="note" style="margin:4px 0 0">Se guardan al salir del cuadro y salen en la chuleta en PDF, donde también se pueden escribir.</p></div></div>';
  if (editable)
    html +=
      '<div class="row" style="margin-top:14px"><button type="button" class="btn ghost" data-act="addTask">Añadir ejercicio del banco</button></div>';
  if (S.view.adding)
    html +=
      '<div class="card" style="margin-top:12px"><div class="field"><label for="addslot">Parte de la sesión</label><select id="addslot">' +
      Object.keys(SLOTS)
        .map(function (clave) {
          return (
            '<option value="' +
            clave +
            '"' +
            (S.view.addSlot === clave ? " selected" : "") +
            ">" +
            SLOTS[clave] +
            "</option>"
          );
        })
        .join("") +
      '</select></div><div class="alts" style="padding:12px 0 0">' +
      altList(sesion, S.view.addSlot || "p1", null, "pickAdd") +
      "</div></div>";
  html += "</main>";
  if (editable) {
    var pend = sesion.tareas.filter(function (tarea) {
      return tarea.dec === "pend";
    }).length;
    html += '<div class="footbar"><div class="inner">';
    if (sesion.estado !== "confirmada") {
      html +=
        '<span class="st">' +
        (pend
          ? pend + " ejercicio" + (pend === 1 ? "" : "s") + " sin decidir"
          : "Todos los ejercicios decididos") +
        "</span>";
      if (pend)
        html +=
          '<button type="button" class="btn ghost" data-act="acceptAll">Aceptar todos</button>';
      html +=
        '<button type="button" class="btn navy" data-act="confirm"' +
        (pend || !sesion.tareas.length ? " disabled" : "") +
        ">Confirmar sesión</button>";
    } else {
      html +=
        '<span class="st">Confirmada ' +
        (sesion.confirmado ? "el " + fdate(ymd(new Date(sesion.confirmado)), "short") : "") +
        ". Puedes seguir ajustándola.</span>";
      html += '<button type="button" class="btn navy" data-act="pdf">Chuleta en PDF</button>';
    }
    html += "</div></div>";
  }
  return html;
}
function taskCard(sesion, tarea, i, editable) {
  var ejercicio = BYID[tarea.bid],
    estado = tarea.dec === "ok" ? "ok" : tarea.dec === "mod" ? "mod" : "";
  var etiqueta =
    tarea.dec === "ok"
      ? '<span class="pill ok">Aceptado</span>'
      : tarea.dec === "mod"
        ? '<span class="pill gold">Modificado</span>'
        : '<span class="pill">Por decidir</span>';
  var same = sesion.tareas.filter(function (otra) {
      return otra.slot === tarea.slot;
    }),
    npri = tarea.slot === "p1" && same.length > 1 ? same.indexOf(tarea) + 1 : 0;
  var html =
    '<article class="task ' +
    estado +
    '" id="t-' +
    tarea.k +
    '"><div class="thead"><span class="tnum">' +
    (i + 1) +
    '</span><span style="flex:1;min-width:0"><span class="tslot">' +
    esc(slotName(tarea.slot)) +
    (npri ? " · ejercicio " + npri : "") +
    (tarea.prin ? " · " + esc(PR[tarea.prin]) : "") +
    " · " +
    esc(tarea.dur) +
    ' min</span><span class="tname" style="display:block">' +
    esc(tarea.nombre) +
    "</span></span>" +
    etiqueta +
    "</div>";
  if (S.view.edit === tarea.k) {
    html +=
      '<div class="tbody">' +
      (ejercicio ? pic(ejercicio) : "") +
      '<div class="edit">' +
      '<div class="field"><label for="e-n">Nombre</label><input id="e-n" value="' +
      esc(tarea.nombre) +
      '"></div>' +
      '<div class="field"><label for="e-d">Duración (minutos)</label><input id="e-d" type="number" inputmode="numeric" min="1" max="60" value="' +
      esc(tarea.dur) +
      '"></div>' +
      '<div class="field"><label for="e-o">Objetivo</label><textarea id="e-o">' +
      esc(tarea.obj) +
      "</textarea></div>" +
      '<div class="field"><label for="e-s">Espacio</label><input id="e-s" value="' +
      esc(espDe(tarea)) +
      '"></div>' +
      '<div class="field"><label for="e-g">Desarrollo</label><textarea id="e-g" rows="5">' +
      esc(tarea.org) +
      "</textarea></div>" +
      '<div class="field"><label for="e-c">Consignas</label><textarea id="e-c">' +
      esc(tarea.cons) +
      "</textarea></div>" +
      '<div class="field"><label for="e-k">Tiempo (series, tiempo y pausa)</label><input id="e-k" value="' +
      esc(tarea.carga || "") +
      '"></div>' +
      '<div class="field"><label for="e-p">Progresión (una línea por serie)</label><textarea id="e-p" rows="3">' +
      esc(
        (progresion(tarea, sesion) || [])
          .map(function (paso) {
            return paso.txt;
          })
          .join("\n"),
      ) +
      "</textarea></div>" +
      '<div class="row"><button type="button" class="btn" data-act="saveEdit" data-k="' +
      tarea.k +
      '">Guardar cambios</button><button type="button" class="btn ghost" data-act="cancelEdit">Cancelar</button></div></div></div>';
  } else {
    html +=
      '<div class="tbody">' +
      (ejercicio
        ? pic(ejercicio)
        : '<div class="diag"><p class="note" style="color:#fff">Ejercicio sin diagrama.</p></div>') +
      '<div class="tdesc"><p><b>Objetivo</b>' +
      esc(tarea.obj) +
      "</p>" +
      (tarea.carga ? "<p><b>Tiempo</b>" + esc(tarea.carga) + "</p>" : "") +
      (espDe(tarea) ? "<p><b>Espacio</b>" + esc(espDe(tarea)) + "</p>" : "") +
      jugHtml(sesion, tarea, editable) +
      "<p><b>Desarrollo</b>" +
      lineas(tarea.org) +
      "</p>" +
      (repasoF11(sesion, tarea)
        ? "<p><b>Repaso del partido</b>Mientras hacen los ejercicios, el entrenador repasa dos o tres situaciones del partido con preguntas al grupo; al terminar, cada jugador dice su esfuerzo de 0 a 10.</p>"
        : "") +
      "<p><b>Consignas</b>" +
      esc(tarea.cons) +
      "</p>" +
      progHtml(tarea, sesion) +
      (BYID[tarea.bid]
        ? '<p class="note" style="margin:0">Modalidad: ' + MODS[BYID[tarea.bid].mod] + "</p>"
        : "") +
      (tarea.src && !/MetodoFutbol|Drive|dosier/i.test(tarea.src)
        ? '<p class="note" style="margin:0">Origen: ' + esc(tarea.src) + "</p>"
        : "") +
      fichaHtml(tarea) +
      "</div></div>";
    if (editable) {
      html +=
        '<div class="tactions">' +
        (tarea.dec !== "ok"
          ? '<button type="button" class="btn small" data-act="accept" data-k="' +
            tarea.k +
            '">Aceptar</button>'
          : "") +
        '<button type="button" class="btn ghost small" data-act="swap" data-k="' +
        tarea.k +
        '">' +
        (S.view.swap === tarea.k ? "Cerrar alternativas" : "Cambiar ejercicio") +
        "</button>" +
        (["per", "ren"].indexOf((team(sesion.equipo) || {}).e) >= 0 &&
        (tarea.slot === "act" || tarea.slot === "cal")
          ? '<button type="button" class="btn ghost small" data-act="f11" data-v="adult" data-k="' +
            tarea.k +
            '">Opciones FIFA 11+</button><button type="button" class="btn ghost small" data-act="f11" data-v="kids" data-k="' +
            tarea.k +
            '">Opciones FIFA 11+ Kids</button>'
          : "") +
        '<button type="button" class="btn ghost small" data-act="edit" data-k="' +
        tarea.k +
        '">Editar</button>' +
        '<button type="button" class="btn danger small" data-act="remove" data-k="' +
        tarea.k +
        '">Quitar</button></div>';
      if (S.view.swap === tarea.k)
        html +=
          '<div class="alts">' +
          altList(sesion, tarea.slot, tarea.bid, "pickSwap", tarea.k) +
          "</div>";
    }
  }
  if (sesion.estado === "confirmada" && sesion.fecha <= today()) {
    var valoracion = tarea.val || 0;
    html +=
      '<div class="val"><b style="font:600 15px/1.2 var(--display)">¿Cómo ha ido el ejercicio?</b><div class="vbtns" role="group" aria-label="Valoración de 1 a 5">';
    for (var numero = 1; numero <= 5; numero++)
      html +=
        '<button type="button" class="vbtn' +
        (numero <= 2 ? " lo" : "") +
        '" data-act="val" data-k="' +
        tarea.k +
        '" data-v="' +
        numero +
        '" aria-pressed="' +
        (valoracion === numero) +
        '" ' +
        (editable ? "" : "disabled") +
        ">" +
        numero +
        "</button>";
    html +=
      '</div><p class="note" style="margin:0">1 no ha funcionado · 2 poco · 3 correcto · 4 bien · 5 muy bien, para repetir</p>' +
      '<div class="field"><label for="v-' +
      tarea.k +
      '">Qué ha funcionado y qué cambiarías</label><textarea id="v-' +
      tarea.k +
      '" data-vobs="' +
      tarea.k +
      '" ' +
      (editable ? "" : "disabled") +
      ">" +
      esc(tarea.valObs || "") +
      "</textarea></div></div>";
  }
  return html + "</article>";
}
function fichaHtml(tarea) {
  var datosFicha = tarea.fic || (BYID[tarea.bid] ? ficha(BYID[tarea.bid]) : null);
  if (!datosFicha) return "";
  return (
    '<div><b>Ficha</b><div class="tags" style="margin-top:4px"><span class="pill">Complejidad ' +
    esc(datosFicha.cx) +
    '</span><span class="pill">' +
    esc(datosFicha.es) +
    '</span><span class="pill">Dinámica ' +
    esc(datosFicha.di) +
    '</span><span class="pill">' +
    esc(datosFicha.si) +
    '</span><span class="pill">' +
    esc(datosFicha.co) +
    '</span><span class="pill gold">' +
    esc(datosFicha.en) +
    "</span></div></div>"
  );
}
function altList(sesion, slot, current, act, k) {
  var equipo = team(sesion.equipo);
  if (S.view.f11 && act === "pickSwap") {
    var kidsW = S.view.f11 === "kids",
      filtrados = BANK.filter(function (ejercicio) {
        return (
          ejercicio.s === slot &&
          ejercicio.id !== current &&
          /FIFA 11\+/.test(ejercicio.src || "") &&
          /Kids/.test(ejercicio.src) === kidsW
        );
      });
    return (
      '<p class="note">' +
      (kidsW ? "Ejercicios del FIFA 11+ Kids" : "Ejercicios del FIFA 11+") +
      " para esta parte de la sesión:</p>" +
      (filtrados
        .map(function (ejercicio) {
          return (
            '<button type="button" class="alt" data-act="pickSwap" data-b="' +
            ejercicio.id +
            '" data-k="' +
            k +
            '">' +
            pic(ejercicio, true) +
            "<b>" +
            esc(ejercicio.n) +
            "</b><small>" +
            esc(ejercicio.src) +
            "</small></button>"
          );
        })
        .join("") || '<p class="note">No hay ejercicios de este programa para esta parte.</p>')
    );
  }
  var list = (
    slot === "p1"
      ? BANK.filter(function (ejercicio) {
          return (ejercicio.s === "pri" || ejercicio.s === "rue") && !tiro(ejercicio);
        })
      : slot === "p2"
        ? BANK.filter(function (ejercicio) {
            return (ejercicio.s === "pri" || ejercicio.s === "act") && tiro(ejercicio);
          })
        : BANK.filter(function (ejercicio) {
            return ejercicio.s === slot && slotOk(slot, ejercicio);
          })
  ).filter(function (ejercicio) {
    return (
      ejercicio.id !== current &&
      (!equipo.mod || ejercicio.mod === "ambos" || ejercicio.mod === equipo.mod)
    );
  });
  list.sort(function (a, ejercicio) {
    var want = S.view.swapPr || sesion.prTarea;
    var puntosA =
      (a.e.indexOf(equipo.e) >= 0 ? 0 : 4) +
      (prOk(a, want) ? 0 : 1) +
      (equipo.mod === "sala" && a.mod !== "sala" ? 2 : 0);
    var puntosB =
      (ejercicio.e.indexOf(equipo.e) >= 0 ? 0 : 4) +
      (prOk(ejercicio, want) ? 0 : 1) +
      (equipo.mod === "sala" && ejercicio.mod !== "sala" ? 2 : 0);
    return puntosA - puntosB;
  });
  return (
    list
      .map(function (ejercicio) {
        return (
          '<button type="button" class="alt" data-act="' +
          act +
          '" data-b="' +
          ejercicio.id +
          '"' +
          (k ? ' data-k="' + k + '"' : "") +
          ">" +
          pic(ejercicio, true) +
          "<b>" +
          esc(ejercicio.n) +
          "</b><small>" +
          MODS[ejercicio.mod] +
          " · " +
          ejercicio.e
            .map(function (etapa) {
              return ETAPAS[etapa];
            })
            .join(", ") +
          (ejercicio.pr ? " · " + esc(PR[ejercicio.pr]) : "") +
          "</small></button>"
        );
      })
      .join("") || '<p class="note">No hay más ejercicios de este tipo en el banco.</p>'
  );
}
function vAcceso() {
  var html = '<div class="section-h"><h2>Acceso a tu equipo</h2></div>';
  if (!ME.uid)
    return (
      html +
      '<div class="empty"><strong>Inicia sesión</strong>Para usar la plataforma tienes que entrar con tu cuenta de Claude.</div>'
    );
  if (ME.solMine && ME.solMine.equipo) {
    var equipoSolicitado = team(ME.solMine.equipo);
    return (
      html +
      '<div class="empty"><strong>Solicitud enviada</strong>Has pedido acceso a ' +
      esc(equipoSolicitado ? equipoSolicitado.n : ME.solMine.equipo) +
      '. En cuanto coordinación la apruebe, verás aquí las sesiones de tu equipo.</div><div class="row" style="justify-content:center;margin-top:10px"><button type="button" class="btn ghost small" data-act="solDel">Cancelar la solicitud</button></div>'
    );
  }
  return (
    html +
    '<div class="card"><p>Todavía no tienes ningún equipo asignado. Elige el tuyo y coordinación te dará acceso. Solo podrás ver y editar las sesiones de ese equipo.</p>' +
    '<div class="row" style="margin-top:10px;align-items:end"><div class="field" style="flex:1;min-width:200px"><label for="solEq">Tu equipo</label><select id="solEq">' +
    TEAMS.map(function (equipo) {
      return '<option value="' + equipo.id + '">' + esc(equipo.n) + "</option>";
    }).join("") +
    '</select></div><button type="button" class="btn" data-act="solSend">Pedir acceso</button></div></div>'
  );
}
function vAccesos() {
  var html =
    '<div class="section-h"><h2>Entrenadores y accesos</h2><span>Cada entrenador solo ve y edita su equipo</span></div>';
  var solicitudes = Object.keys(S.sol).filter(function (usuario) {
    return S.sol[usuario] && S.sol[usuario].equipo;
  });
  if (solicitudes.length) {
    html +=
      '<div class="card" style="display:grid;gap:10px;border-color:var(--gold)"><b style="font:700 19px/1.1 var(--display)">Solicitudes pendientes</b>' +
      solicitudes
        .map(function (usuario) {
          var equipoSolicitado = team(S.sol[usuario].equipo);
          return (
            '<div class="row" style="justify-content:space-between"><span><b>' +
            esc(who(usuario)) +
            "</b> pide acceso a <b>" +
            esc(equipoSolicitado ? equipoSolicitado.n : S.sol[usuario].equipo) +
            '</b></span><span class="row"><button type="button" class="btn small" data-act="solOk" data-u="' +
            esc(usuario) +
            '">Aprobar</button><button type="button" class="btn danger small" data-act="solNo" data-u="' +
            esc(usuario) +
            '">Rechazar</button></span></div>'
          );
        })
        .join("") +
      "</div>";
  }
  html += vAltas();
  html += vBajasCoord();
  var usuarios = Object.keys(S.asig);
  html +=
    '<div class="card" style="display:grid;gap:12px;margin-top:10px">' +
    (usuarios.length
      ? usuarios
          .map(function (usuario) {
            var equiposUsuario = S.asig[usuario] || [];
            return (
              '<div><div class="row" style="justify-content:space-between"><b style="font:600 18px/1.1 var(--display)">' +
              esc(who(usuario)) +
              "</b>" +
              '<span class="row">' +
              (equiposUsuario.length ? "" : '<span class="pill bad">Sin acceso</span>') +
              (SB && usuario !== ME.uid
                ? '<button type="button" class="btn small danger" data-bj="abrir" data-u="' +
                  esc(usuario) +
                  '">Dar de baja</button>'
                : "") +
              "</span>" +
              '</div><div class="days" style="margin-top:6px">' +
              TEAMS.map(function (equipo) {
                return (
                  '<label><input type="checkbox" data-act="asigT" data-u="' +
                  esc(usuario) +
                  '" data-t="' +
                  equipo.id +
                  '"' +
                  (equiposUsuario.indexOf(equipo.id) >= 0 ? " checked" : "") +
                  "> " +
                  esc(equipo.n) +
                  "</label>"
                );
              }).join("") +
              "</div></div>"
            );
          })
          .join("")
      : '<p class="note" style="margin:0">Todavía no hay entrenadores. ' +
        (SB
          ? "Dales de alta arriba con su correo, o pásales el código del club para que se registren ellos."
          : "Comparte la plataforma con ellos: al entrar, cada uno elige su equipo y te llega aquí la solicitud.") +
        "</p>") +
    "</div>";
  return html;
}
async function saveAsig() {
  try {
    await S.db
      .doc("config/asignaciones")
      .set({ entrenadores: JSON.parse(JSON.stringify(S.asig)), t: Date.now() });
  } catch (e) {
    toast("No se han podido guardar los accesos.");
  }
}
async function darEquipo(usuario, idEquipo) {
  var equiposUsuario = (S.asig[usuario] || []).slice();
  if (equiposUsuario.indexOf(idEquipo) < 0) equiposUsuario.push(idEquipo);
  S.asig[usuario] = equiposUsuario;
  await saveAsig();
  try {
    var jugadores = plantilla(idEquipo);
    if (jugadores.length)
      await S.db
        .doc("cuentas/" + usuario + "/plantillas/" + idEquipo)
        .set({ l: JSON.parse(JSON.stringify(jugadores)), t: Date.now() });
    var idsSesiones = Object.keys(S.sessions).filter(function (id) {
      return S.sessions[id].equipo === idEquipo;
    });
    for (var i = 0; i < idsSesiones.length; i++)
      await S.db
        .collection(sesCol(usuario))
        .doc(idsSesiones[i])
        .set(clean(S.sessions[idsSesiones[i]]));
  } catch (e) {
    toast("El acceso está dado, pero no se han podido copiar todas las sesiones.");
  }
}
var PLAN_ED = null;
function vMesos() {
  var lista = PLAN_ED || MESOS,
    editable = !!PLAN_ED,
    opciones = function (valor, vacio) {
      return (
        (vacio ? '<option value="">—</option>' : "") +
        Object.keys(PR)
          .map(function (clave) {
            return (
              '<option value="' +
              clave +
              '"' +
              (valor === clave ? " selected" : "") +
              ">" +
              esc(PR[clave]) +
              "</option>"
            );
          })
          .join("")
      );
    };
  var html =
    '<div class="section-h"><h2>Planificación de la metodología</h2><span>Mesociclos del club</span></div>';
  if (!editable) {
    if (!lista.length)
      return (
        html +
        '<div class="empty"><strong>Todavía no hay planificación</strong>Mientras no la diseñes, los equipos solo muestran su categoría, partidos y plantilla, sin sesiones automáticas.<div class="row" style="justify-content:center;margin-top:10px"><button type="button" class="btn" data-pl="nueva">Diseñar la planificación</button>' +
        (S.mesosGen.length
          ? '<button type="button" class="btn ghost" data-pl="modelo">Partir del modelo de Metodix</button>'
          : "") +
        "</div></div>"
      );
    var hoy = today();
    return (
      html +
      '<div class="scroll"><table><thead><tr><th>Mesociclo</th><th>Fechas</th><th>Principio principal</th><th>Secundario</th><th>Contenido</th></tr></thead><tbody>' +
      lista
        .map(function (meso) {
          var enCurso = hoy >= meso.ini && hoy <= meso.fin;
          return (
            "<tr" +
            (enCurso ? ' style="background:#F6EDCC"' : "") +
            "><td><b>" +
            esc(meso.id) +
            "</b>" +
            (enCurso ? ' <span class="pill gold">Ahora</span>' : "") +
            "</td><td>" +
            esc(fdate(meso.ini, "short")) +
            " – " +
            esc(fdate(meso.fin, "short")) +
            "</td><td>" +
            esc(PR[meso.p] || "") +
            "</td><td>" +
            esc(meso.sp ? PR[meso.sp] || "" : "–") +
            "</td><td>" +
            esc(meso.s || "") +
            "</td></tr>"
          );
        })
        .join("") +
      "</tbody></table></div>" +
      (S.readOnly
        ? ""
        : '<button type="button" class="btn ghost" data-pl="editar" style="margin-top:10px">Editar la planificación</button>')
    );
  }
  html +=
    '<div class="card" style="display:grid;gap:10px">' +
    lista
      .map(function (meso, indice) {
        return (
          '<div class="pl-fila" data-i="' +
          indice +
          '" style="display:grid;grid-template-columns:90px 1fr 1fr;gap:8px;padding-bottom:10px;border-bottom:1px dashed var(--line)">' +
          '<div class="field"><label>Nombre</label><input class="pl-id" value="' +
          esc(meso.id || "") +
          '"></div>' +
          '<div class="field"><label>Inicio</label><input type="date" class="pl-ini" value="' +
          esc(meso.ini || "") +
          '"></div>' +
          '<div class="field"><label>Fin</label><input type="date" class="pl-fin" value="' +
          esc(meso.fin || "") +
          '"></div>' +
          '<div class="field" style="grid-column:1/3"><label>Principio principal</label><select class="pl-p">' +
          opciones(meso.p) +
          "</select></div>" +
          '<div class="field"><label>Secundario</label><select class="pl-sp">' +
          opciones(meso.sp, true) +
          "</select></div>" +
          '<div class="field" style="grid-column:1/3"><label>Contenido</label><input class="pl-s" value="' +
          esc(meso.s || "") +
          '" placeholder="Qué se trabaja en este mesociclo"></div>' +
          '<div style="align-self:end"><button type="button" class="btn danger small" data-pl="quitar" data-i="' +
          indice +
          '">Quitar</button></div></div>'
        );
      })
      .join("") +
    '<div class="row"><button type="button" class="btn ghost" data-pl="anadir">Añadir mesociclo</button></div></div>' +
    '<div class="row" style="margin-top:10px"><button type="button" class="btn" data-pl="guardar">Guardar planificación</button><button type="button" class="btn ghost" data-pl="cancelar">Cancelar</button></div>';
  return html;
}
function leePlan() {
  return [].map.call(document.querySelectorAll(".pl-fila"), function (fila) {
    var leer = function (selector) {
      return fila.querySelector(selector).value.trim();
    };
    return {
      id: leer(".pl-id"),
      ini: leer(".pl-ini"),
      fin: leer(".pl-fin"),
      p: leer(".pl-p"),
      sp: leer(".pl-sp") || null,
      s: leer(".pl-s"),
    };
  });
}
document.addEventListener("click", async function (e) {
  var b = e.target.closest("[data-pl]");
  if (!b) return;
  var a = b.dataset.pl;
  if (a === "nueva") {
    PLAN_ED = [{ id: "1", ini: S.week, fin: addDays(S.week, 34), p: "pm", sp: null, s: "" }];
    return stay();
  }
  if (a === "modelo") {
    PLAN_ED = JSON.parse(JSON.stringify(S.mesosGen));
    return stay();
  }
  if (a === "editar") {
    PLAN_ED = JSON.parse(JSON.stringify(MESOS));
    return stay();
  }
  if (a === "cancelar") {
    PLAN_ED = null;
    return stay();
  }
  if (a === "anadir") {
    PLAN_ED = leePlan();
    var u = PLAN_ED[PLAN_ED.length - 1],
      ini = u && u.fin ? addDays(u.fin, 1) : S.week;
    PLAN_ED.push({
      id: String(PLAN_ED.length + 1),
      ini: ini,
      fin: addDays(ini, 34),
      p: "pm",
      sp: null,
      s: "",
    });
    return stay();
  }
  if (a === "quitar") {
    PLAN_ED = leePlan();
    PLAN_ED.splice(+b.dataset.i, 1);
    return stay();
  }
  if (a === "guardar") {
    var l = leePlan();
    for (var i = 0; i < l.length; i++) {
      if (!l[i].id || !l[i].ini || !l[i].fin || l[i].fin < l[i].ini) {
        toast("Revisa el mesociclo " + (i + 1) + ": falta el nombre o las fechas no cuadran.");
        return;
      }
    }
    l.sort(function (x, y) {
      return x.ini.localeCompare(y.ini);
    });
    b.disabled = true;
    try {
      await S.db.doc("config/club").set(Object.assign({}, S.cfgClub || {}, { mesos: l }));
      PLAN_ED = null;
      await cargaClub();
      toast("Planificación guardada");
      render();
    } catch (err) {
      toast("No se ha podido guardar: " + ((err && err.message) || ""));
      b.disabled = false;
    }
  }
});
function vCoord() {
  var html = vAccesos() + (sinPlan() || PLAN_ED ? vMesos() : "") + weekNav(),
    fin = addDays(S.week, 6),
    rows = [],
    peores = [],
    high = [],
    pendientes = [];
  TEAMS.forEach(function (equipo) {
    var list = weekDates(equipo.id, S.week),
      conf = 0,
      tiempo = 0,
      val = 0,
      valTot = 0;
    list.forEach(function (fecha) {
      var sesion = sessionFor(equipo.id, fecha);
      if (sesion.estado === "confirmada") {
        conf++;
        var estado = planState(sesion);
        if (estado && estado.k === "ok") tiempo++;
      } else pendientes.push(sesion);
      if (sesion.estado === "confirmada" && fecha <= today())
        sesion.tareas.forEach(function (tarea) {
          valTot++;
          if (tarea.val) val++;
        });
    });
    rows.push(
      "<tr><td><b>" +
        esc(equipo.n) +
        '</b></td><td class="n">' +
        list.length +
        '</td><td class="n">' +
        conf +
        '</td><td class="n">' +
        tiempo +
        '</td><td class="n">' +
        (valTot ? val + "/" + valTot : "–") +
        "</td><td>" +
        (list.length
          ? conf === list.length
            ? '<span class="pill ok">Al día</span>'
            : '<span class="pill ' +
              (list.some(function (fecha) {
                return fecha < today() && sessionFor(equipo.id, fecha).estado !== "confirmada";
              })
                ? "bad"
                : "gold") +
              '">' +
              (list.length - conf) +
              " por confirmar</span>"
          : '<span class="pill">Sin días configurados</span>') +
        "</td></tr>",
    );
  });
  Object.keys(S.sessions).forEach(function (id) {
    var sesion = S.sessions[id];
    (sesion.tareas || []).forEach(function (tarea) {
      if (tarea.val && tarea.val <= 2) peores.push([sesion, tarea]);
      if (tarea.val >= 4) high.push([sesion, tarea]);
    });
  });
  html +=
    '<div class="section-h"><h2>Estado de la semana</h2><span>' +
    fdate(S.week, "short") +
    " – " +
    fdate(fin, "short") +
    "</span></div>";
  html +=
    '<div class="scroll"><table><thead><tr><th>Equipo</th><th>Sesiones</th><th>Confirmadas</th><th>Con antelación</th><th>Valorados</th><th>Estado</th></tr></thead><tbody>' +
    rows.join("") +
    "</tbody></table></div>";
  if (pendientes.length)
    html +=
      '<div class="section-h"><h2>Por confirmar</h2><span>' +
      pendientes.length +
      ' sesiones</span></div><ul class="list">' +
      pendientes
        .map(function (sesion) {
          return (
            '<li><button type="button" class="item" data-act="open" data-t="' +
            sesion.equipo +
            '" data-f="' +
            sesion.fecha +
            '"><span class="date">' +
            fdate(sesion.fecha, "day") +
            "<small>" +
            fdate(sesion.fecha, "mon") +
            '</small></span><span><span class="iname">' +
            esc(team(sesion.equipo).n) +
            " · " +
            esc(PR[sesion.pr]) +
            '</span><span class="tags">' +
            statusPills(sesion) +
            '</span></span><span aria-hidden="true">›</span></button></li>'
          );
        })
        .join("") +
      "</ul>";
  html +=
    '<div class="grid2"><div class="card"><h3 style="font:700 20px/1.1 var(--display);margin-bottom:6px">Ejercicios que no han funcionado (1-2)</h3>' +
    (peores.length
      ? '<ul style="margin:0;padding-left:18px">' +
        peores
          .slice(0, 12)
          .map(function (entrada) {
            return (
              "<li>" +
              esc(entrada[1].nombre) +
              " · " +
              esc(team(entrada[0].equipo).n) +
              ", " +
              fdate(entrada[0].fecha, "short") +
              (entrada[1].valObs ? " — " + esc(entrada[1].valObs) : "") +
              "</li>"
            );
          })
          .join("") +
        "</ul>"
      : '<p class="note">Ninguno todavía.</p>') +
    "</div>" +
    '<div class="card"><h3 style="font:700 20px/1.1 var(--display);margin-bottom:6px">Ejercicios para el banco del club (4-5)</h3>' +
    (high.length
      ? '<ul style="margin:0;padding-left:18px">' +
        high
          .slice(0, 12)
          .map(function (entrada) {
            return (
              "<li>" +
              esc(entrada[1].nombre) +
              " · " +
              esc(team(entrada[0].equipo).n) +
              " (" +
              entrada[1].val +
              "/5)</li>"
            );
          })
          .join("") +
        "</ul>"
      : '<p class="note">Ninguno todavía.</p>') +
    "</div></div>";
  html += vFichasCoord();
  if (!(sinPlan() || PLAN_ED)) html += vMesos();
  html +=
    '<div class="section-h"><h2>Días de entrenamiento</h2><span>Los borradores salen de estos días</span></div><div class="card" style="display:grid;gap:12px">';
  TEAMS.forEach(function (equipo) {
    var dias = teamDays(equipo);
    var alterna = teamAlt(equipo),
      altW = alterna ? addDays(monday(alterna.ref), alterna.par * 7) : "";
    var altTxt =
      '<span class="note alt-ed" style="margin:0;display:flex;gap:6px;align-items:center;flex-wrap:wrap;font-weight:400">Alterno: <select data-alt="d" data-t="' +
      equipo.id +
      '"' +
      (S.readOnly ? " disabled" : "") +
      '><option value="">Ninguno</option>' +
      dias
        .map(function (k) {
          return (
            '<option value="' +
            k +
            '"' +
            (alterna && alterna.d === k ? " selected" : "") +
            ">" +
            DOW[k] +
            "</option>"
          );
        })
        .join("") +
      "</select>" +
      (alterna
        ? ' una semana sí y otra no, desde la del <input type="date" data-alt="ref" data-t="' +
          equipo.id +
          '" value="' +
          esc(altW) +
          '"' +
          (S.readOnly ? " disabled" : "") +
          ">"
        : "") +
      "</span>";
    html +=
      '<div class="row" style="justify-content:space-between"><b style="font:600 18px/1 var(--display);min-width:150px">' +
      esc(equipo.n) +
      altTxt.replace("<span", "<br><span") +
      '</b><div class="days">' +
      [1, 2, 3, 4, 5, 6, 0]
        .map(function (k) {
          return (
            '<label><input type="checkbox" data-act="day" data-t="' +
            equipo.id +
            '" data-d="' +
            k +
            '"' +
            (dias.indexOf(k) >= 0 ? " checked" : "") +
            (S.readOnly ? " disabled" : "") +
            ">" +
            DOW[k].slice(0, 3) +
            "</label>"
          );
        })
        .join("") +
      "</div></div>";
  });
  html += "</div>";
  html +=
    '<div class="section-h"><h2>Banco de ejercicios</h2><span>' +
    BANK.length +
    " ejercicios con diagrama</span></div>";
  var filtroEtapa = S.view.fe || "todas";
  html +=
    '<div class="chips" role="group" aria-label="Filtrar por etapa">' +
    ["todas", "ini", "des", "per", "ren"]
      .map(function (e) {
        return (
          '<button type="button" class="chip" data-act="fe" data-e="' +
          e +
          '" aria-pressed="' +
          (filtroEtapa === e) +
          '">' +
          (e === "todas" ? "Todas" : ETAPAS[e]) +
          "</button>"
        );
      })
      .join("") +
    "</div>";
  var filtroParte = S.view.fs || "todas",
    PARTES = {
      todas: "Todas las partes",
      act: "Calentamiento",
      p1: "Primera parte",
      p2: "Segunda parte",
      abp: "Balón parado",
      par: "Tercera parte",
      fis: "Preparación física",
      por: "Porteros",
      cal: "Vuelta a la calma",
    };
  var inFs = function (ejercicio) {
    return (
      filtroParte === "todas" ||
      (filtroParte === "p1"
        ? (ejercicio.s === "rue" || ejercicio.s === "pri") && !tiro(ejercicio)
        : filtroParte === "p2"
          ? (ejercicio.s === "pri" || ejercicio.s === "act") && tiro(ejercicio)
          : filtroParte === "act"
            ? ejercicio.s === "act" && !tiro(ejercicio)
            : ejercicio.s === filtroParte)
    );
  };
  html +=
    '<div class="chips" role="group" aria-label="Filtrar por parte de la sesión" style="margin-top:8px">' +
    Object.keys(PARTES)
      .map(function (e) {
        return (
          '<button type="button" class="chip" data-act="fs" data-e="' +
          e +
          '" aria-pressed="' +
          (filtroParte === e) +
          '">' +
          PARTES[e] +
          "</button>"
        );
      })
      .join("") +
    "</div>";
  var filtroModalidad = S.view.fm || "todas",
    MODALIDADES = { todas: "Sala y campo", sala: "Solo fútbol sala", campo: "Solo fútbol campo" };
  html +=
    '<div class="chips" role="group" aria-label="Filtrar por modalidad" style="margin-top:8px">' +
    Object.keys(MODALIDADES)
      .map(function (e) {
        return (
          '<button type="button" class="chip" data-act="fm" data-e="' +
          e +
          '" aria-pressed="' +
          (filtroModalidad === e) +
          '">' +
          MODALIDADES[e] +
          "</button>"
        );
      })
      .join("") +
    "</div>";
  var ejerciciosFiltrados = BANK.filter(function (ejercicio) {
    return (
      (filtroEtapa === "todas" || ejercicio.e.indexOf(filtroEtapa) >= 0) &&
      inFs(ejercicio) &&
      (filtroModalidad === "todas" || ejercicio.mod === filtroModalidad)
    );
  });
  html +=
    leyenda() +
    '<p class="note">' +
    ejerciciosFiltrados.length +
    " ejercicios. Cada ejercicio indica si es de sala, de campo o sirve para los dos.</p>";
  html +=
    '<div class="bank">' +
    ejerciciosFiltrados
      .map(function (ejercicio) {
        return (
          '<div class="alt">' +
          pic(ejercicio, true) +
          "<b>" +
          esc(ejercicio.n) +
          "</b><small>" +
          MODS[ejercicio.mod] +
          " · " +
          esc(
            ejercicio.s === "pri"
              ? "Primera o segunda parte"
              : ejercicio.s === "rue"
                ? "Primera parte"
                : SLOTS[ejercicio.s],
          ) +
          (ejercicio.s === "pri"
            ? hasGoal(ejercicio)
              ? " · con finalización"
              : " · elementos"
            : "") +
          (ejercicio.pr ? " · " + esc(PR[ejercicio.pr]) : "") +
          " · " +
          ejercicio.e
            .map(function (e) {
              return ETAPAS[e];
            })
            .join(", ") +
          "</small></div>"
        );
      })
      .join("") +
    "</div>";
  if (S.dl && ME.owner)
    html +=
      '<div class="row" style="margin-top:16px"><button type="button" class="btn ghost" data-act="export">Descargar todas las sesiones (para integrarlas en la app)</button></div>';
  return html;
}
function render() {
  if (S.acceso) {
    if (!document.getElementById("acceso")) app.innerHTML = vLogin(S.acceso, S.accesoMsg);
    return;
  }
  if (!S.ready) {
    app.innerHTML = '<p class="loading">Cargando…</p>';
    return;
  }
  var scrollPrevio = window.scrollY;
  if (S.miBaja && S.view.name !== "partido") {
    app.innerHTML = vMiBaja();
  } else if (S.view.name === "session") {
    var sesion = S.view.s;
    if (
      sesion &&
      S.sessions[sesion.id] &&
      S.sessions[sesion.id] !== sesion &&
      !sesion.dirty &&
      (S.sessions[sesion.id].actualizado || 0) > (sesion.actualizado || 0)
    )
      S.view.s = JSON.parse(JSON.stringify(S.sessions[sesion.id]));
    app.innerHTML = vSession();
  } else if (S.view.name === "partido") app.innerHTML = vPartido();
  else if (S.view.name === "darBaja") app.innerHTML = vDarBaja();
  else if (S.view.name === "partidos") app.innerHTML = vPartidosLista();
  else if (S.view.name === "evjug") app.innerHTML = vEvJugador();
  else if (S.view.name === "evaluar") app.innerHTML = vEvaluar();
  else if (S.view.name === "evtabla") app.innerHTML = vEvTabla();
  else app.innerHTML = vHome();
  if (S.keepOpen) {
    var detallesAbiertos = document.querySelector("#t-" + S.keepOpen + " .plan details");
    if (detallesAbiertos) detallesAbiertos.open = true;
    S.keepOpen = null;
  }
  if (S.keepScroll) {
    window.scrollTo(0, scrollPrevio);
    S.keepScroll = false;
  }
}
function go(vista) {
  S.view = vista;
  render();
  window.scrollTo(0, 0);
}
function stay() {
  S.keepScroll = true;
  render();
}
