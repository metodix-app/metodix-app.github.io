"use strict";

/* ================= BORRADORES ================= */
function tipoFor(idEquipo, fecha) {
  var equipo = team(idEquipo),
    days = daysOn(equipo, fecha);
  if (days.indexOf(pdate(fecha).getDay()) < 0) return "media";
  var order = days
    .map(function (dia) {
      return (dia + 6) % 7;
    })
    .sort(function (a, b) {
      return a - b;
    });
  if (order.length < 2) return "media";
  var posicion = order.indexOf((pdate(fecha).getDay() + 6) % 7);
  return posicion === 0 ? "post" : posicion === order.length - 1 ? "pre" : "media";
}
function estructura(equipo, fecha, tipo) {
  var diaSemana = pdate(fecha).getDay(),
    corta = equipo.dur < 90 || (equipo.cortos && equipo.cortos.indexOf(diaSemana) >= 0);
  return ESTR[tipo + (corta ? "60" : "90")];
}
function prOk(ejercicio, principio) {
  return ejercicio.pr === principio || !!(ejercicio.prs && ejercicio.prs.indexOf(principio) >= 0);
}
function hasGoal(ejercicio) {
  return !!(ejercicio.fin || (ejercicio.d && ejercicio.d.g && ejercicio.d.g.length));
}
var TIRO_SI = {
    cal02: 1,
    cal03: 1,
    cal04: 1,
    cal05: 1,
    cal07: 1,
    cal13: 1,
    cal16: 1,
    cal17: 1,
    cal25: 1,
    mf_A019AC: 1,
  },
  TIRO_NO = { fs08: 1, cal29: 1, cal35: 1 };
var TIRO_RE =
  /\btiro\b|\btira(n|r)? a (puerta|porter)|disparo|dispar(a|ar)\b|remat|chut|golpeo a (puerta|porter)|a porter[ií]a|miniporter|finalizar con|\bgol\b/i;
function tiro(ejercicio) {
  if (!ejercicio) return false;
  if (TIRO_NO[ejercicio.id]) return false;
  return !!(
    TIRO_SI[ejercicio.id] ||
    hasGoal(ejercicio) ||
    TIRO_RE.test([ejercicio.n, ejercicio.o, ejercicio.g].join(" "))
  );
}
function slotOk(slot, ejercicio) {
  if (!ejercicio) return true;
  if (slot === "act" || slot === "p1") return !tiro(ejercicio);
  if (slot === "p2") return tiro(ejercicio);
  return true;
}
function repasoF11(s, x) {
  return s.tipo === "post" && x.slot === "cal" && /FIFA/.test(x.src || "");
}
function pic(ejercicio, small) {
  if (ejercicio.d) return diag(ejercicio.d, small);
  return ejercicio.img
    ? '<div class="diag img"><img src="' +
        esc(ejercicio.img) +
        '" alt="Diagrama: ' +
        esc(ejercicio.n) +
        '" loading="lazy"></div>'
    : '<div class="diag"><p class="note" style="color:#fff;margin:0">Ejercicio sin diagrama.</p></div>';
}
function candidates(slot, etapa, principio, tipo) {
  var candidatos = candidates0(slot, etapa, principio, tipo);
  if (MODQ === "sala") {
    var enCandidatos = {};
    candidatos.forEach(function (ejercicio) {
      enCandidatos[ejercicio.id] = 1;
    });
    var encaja = function (ejercicio) {
      return (
        (slot === "p1"
          ? ejercicio.s === "rue" || ejercicio.s === "pri"
          : slot === "p2"
            ? ejercicio.s === "pri"
            : ejercicio.s === slot) && slotOk(slot, ejercicio)
      );
    };
    candidatos = candidatos.concat(
      BANK.filter(function (ejercicio) {
        return (
          ejercicio.mod === "sala" &&
          !enCandidatos[ejercicio.id] &&
          ejercicio.e.indexOf(etapa) >= 0 &&
          encaja(ejercicio)
        );
      }),
    );
  }
  return candidatos.filter(function (ejercicio) {
    return slotOk(slot, ejercicio);
  });
}
function candidates0(slot, etapa, principio, tipo) {
  var valeEtapa = function (ejercicio) {
    return ejercicio.e.indexOf(etapa) >= 0 && modOk(ejercicio);
  };
  if (slot === "cal") {
    var lc = BANK.filter(function (ejercicio) {
      return (
        ejercicio.s === "cal" &&
        valeEtapa(ejercicio) &&
        (tipo === "post" ? ejercicio.post : ejercicio.pre)
      );
    });
    if (lc.length) return lc;
  }
  if (slot === "par") {
    var partidos = BANK.filter(function (ejercicio) {
        return ejercicio.s === "par" && valeEtapa(ejercicio);
      }),
      partidosPrincipio = partidos.filter(function (ejercicio) {
        return principio && prOk(ejercicio, principio);
      });
    return partidosPrincipio.length >= 2 ? partidosPrincipio : partidos;
  }
  if (slot === "act" || slot === "par" || slot === "cal")
    return BANK.filter(function (ejercicio) {
      return ejercicio.s === slot && valeEtapa(ejercicio);
    });
  var principales = BANK.filter(function (ejercicio) {
    return ejercicio.s === "pri" && valeEtapa(ejercicio) && prOk(ejercicio, principio);
  });
  if (slot === "p1") {
    var simp = principales.filter(function (ejercicio) {
        return ejercicio.sv === "a" && !tiro(ejercicio);
      }),
      sinTiro = principales.filter(function (ejercicio) {
        return !ejercicio.sv && !tiro(ejercicio);
      });
    return simp.concat(
      sinTiro,
      BANK.filter(function (ejercicio) {
        return ejercicio.s === "rue" && valeEtapa(ejercicio) && !tiro(ejercicio);
      }),
    );
  }
  if (slot === "p2") {
    var conFinalizacion = principales
      .filter(function (ejercicio) {
        return tiro(ejercicio) && !ejercicio.sv;
      })
      .concat(
        principales.filter(function (ejercicio) {
          return tiro(ejercicio) && ejercicio.sv;
        }),
      );
    var activacionTiro = BANK.filter(function (ejercicio) {
      return ejercicio.s === "act" && valeEtapa(ejercicio) && tiro(ejercicio);
    });
    return (
      conFinalizacion.length
        ? conFinalizacion
        : BANK.filter(function (ejercicio) {
            return ejercicio.s === "pri" && valeEtapa(ejercicio) && tiro(ejercicio);
          })
    ).concat(activacionTiro);
  }
  return BANK.filter(function (ejercicio) {
    return ejercicio.s === slot && valeEtapa(ejercicio);
  });
}
function fromBank(ejercicio, slot, duracion, principio) {
  var datosFicha = ficha(ejercicio);
  return {
    k: uid(),
    bid: ejercicio.id,
    slot: slot,
    nombre: ejercicio.n,
    dur: duracion,
    obj: ejercicio.o,
    org: ejercicio.g.replace("{regla}", REGLA[principio] || REGLA.jc),
    cons: ejercicio.c,
    esp: ejercicio.esp || "",
    fic: datosFicha,
    carga: ejercicio.ser ? ejercicio.ser : carga(duracion, datosFicha.di),
    src: ejercicio.src ? ejercicio.src + (ejercicio.cat ? " · " + ejercicio.cat : "") : "",
    dec: "pend",
  };
}
function club(list) {
  if (MODQ === "sala") {
    var deSala = list.filter(function (ejercicio) {
      return ejercicio.mod === "sala";
    });
    if (deSala.length)
      return deSala.concat(
        list.filter(function (ejercicio) {
          return ejercicio.mod === "ambos";
        }),
      );
  }
  return list;
}
function makeDraft(idEquipo, fecha, tipo) {
  var prevQ = MODQ;
  MODQ = (team(idEquipo) || {}).mod || null;
  try {
    return makeDraft0(idEquipo, fecha, tipo);
  } finally {
    MODQ = prevQ;
  }
}
function makeDraft0(idEquipo, fecha, tipo) {
  var equipo = team(idEquipo),
    infoMeso = mesoFor(fecha),
    meso = infoMeso.m,
    seed = hash(idEquipo + fecha),
    principios = ["pm", "pf", "pa", "sb", "ap", "rp"];
  tipo = tipo || tipoFor(idEquipo, fecha);
  var principioMeso =
    meso.p === "jc" || meso.p === "co" ? principios[seed % principios.length] : meso.p;
  var psec =
    meso.sp ||
    (meso.p === "jc" || meso.p === "co"
      ? principios[(seed + 3) % principios.length]
      : principioMeso);
  var regla = meso.p === "jc" || meso.p === "co" ? meso.p : principioMeso;
  var used = {},
    count = {};
  var tareas = estructura(equipo, fecha, tipo)
    .map(function (hueco) {
      var principio =
        hueco[0] === "p1" || hueco[0] === "p2"
          ? hueco[2] === "s"
            ? psec
            : principioMeso
          : hueco[0] === "par"
            ? principioMeso
            : null;
      var candidatos = candidates(hueco[0], equipo.e, principio, tipo),
        free = club(
          candidatos.filter(function (ejercicio) {
            return !used[ejercicio.id];
          }),
        );
      if (!free.length && principio !== principioMeso)
        free = club(
          candidates(hueco[0], equipo.e, principioMeso, tipo).filter(function (ejercicio) {
            return !used[ejercicio.id];
          }),
        );
      if (!free.length) free = candidatos;
      var numero = (count[hueco[0]] = (count[hueco[0]] || 0) + 1);
      var desfase =
        { post: 0, media: 1, pre: 2 }[tipo] + Math.floor(pdate(fecha).getTime() / 604800000);
      var ejercicio = free.length
        ? free[
            (desfase +
              numero -
              1 +
              (hueco[0] === "act" || hueco[0] === "par" || hueco[0] === "cal" ? seed : 0)) %
              free.length
          ]
        : null;
      if (!ejercicio) return null;
      used[ejercicio.id] = 1;
      var tarea = fromBank(ejercicio, hueco[0], hueco[1], regla);
      if (principio) tarea.prin = principio;
      return tarea;
    })
    .filter(Boolean);
  var objs = [];
  if (tipo === "post") objs.push("Recuperar del esfuerzo del partido y corregir lo visto en él.");
  objs.push(OBJP[principioMeso]);
  if (psec !== principioMeso && tipo !== "media") objs.push(OBJP[psec]);
  objs.push("Finalizar las acciones aplicando el principio trabajado.");
  if (tipo === "pre") {
    objs.push("Ensayar las acciones a balón parado a favor y en contra.");
    objs.push("Aplicar lo trabajado en situación de partido con menos volumen.");
  }
  return {
    id: idEquipo + "_" + fecha,
    equipo: idEquipo,
    fecha: fecha,
    meso: meso.id,
    pr: meso.p,
    prTarea: principioMeso,
    prSec: psec,
    tipo: tipo,
    objs: objs,
    paron: infoMeso.paron,
    estado: "borrador",
    tareas: tareas,
    virtual: true,
    v: EST_V,
    creado: Date.now(),
  };
}
function sessionFor(idEquipo, fecha) {
  return S.sessions[idEquipo + "_" + fecha] || (sinPlan() ? null : makeDraft(idEquipo, fecha));
}
function sinPlan() {
  return !MESOS.length;
}
function weekDates(idEquipo, lunes) {
  var equipo = team(idEquipo),
    days = sinPlan() ? [] : daysOn(equipo, lunes),
    fechas = [];
  for (var i = 0; i < 7; i++) {
    var fecha = addDays(lunes, i),
      diaSemana = pdate(fecha).getDay();
    if (days.indexOf(diaSemana) >= 0) fechas.push(fecha);
  }
  Object.keys(S.sessions).forEach(function (id) {
    var sesion = S.sessions[id];
    if (
      sesion.equipo === idEquipo &&
      sesion.fecha >= lunes &&
      sesion.fecha <= addDays(lunes, 6) &&
      fechas.indexOf(sesion.fecha) < 0
    )
      fechas.push(sesion.fecha);
  });
  return fechas.sort();
}
function planState(sesion) {
  if (sesion.estado !== "confirmada" || !sesion.confirmado) return null;
  var fechaConfirmada = ymd(new Date(sesion.confirmado));
  if (fechaConfirmada < sesion.fecha) return { k: "ok", t: "Confirmada con antelación" };
  if (fechaConfirmada === sesion.fecha) return { k: "mid", t: "Confirmada el mismo día" };
  return { k: "bad", t: "Confirmada después del entrenamiento" };
}
function statusPills(sesion) {
  var html = "";
  if (sesion.estado !== "confirmada") {
    var pend = (sesion.tareas || []).filter(function (tarea) {
      return tarea.dec === "pend";
    }).length;
    html +=
      '<span class="pill gold">Borrador · ' +
      (sesion.virtual ? "sin revisar" : pend + " por decidir") +
      "</span>";
    if (sesion.fecha < today()) html += '<span class="pill bad">Sin confirmar</span>';
  } else {
    var estado = planState(sesion);
    if (estado) html += '<span class="pill ' + estado.k + '">' + estado.t + "</span>";
    if (sesion.fecha <= today()) {
      var valoradas = sesion.tareas.filter(function (tarea) {
          return tarea.val;
        }).length,
        total = sesion.tareas.length;
      html +=
        '<span class="pill ' +
        (valoradas === total ? "ok" : valoradas ? "mid" : "bad") +
        '">Valorados ' +
        valoradas +
        "/" +
        total +
        "</span>";
    }
  }
  return html;
}

var EST_V = 2;
function ajusta(sesion) {
  var prevQ = MODQ;
  MODQ = sesion && team(sesion.equipo) ? team(sesion.equipo).mod : null;
  try {
    return ajusta0(sesion);
  } finally {
    MODQ = prevQ;
  }
}
function ajusta0(sesion) {
  if (!sesion || (sesion.v || 0) >= EST_V || !Array.isArray(sesion.tareas)) return false;
  var equipo = team(sesion.equipo);
  if (!equipo) return false;
  var tipo = sesion.tipo || tipoFor(equipo.id, sesion.fecha),
    huecos = estructura(equipo, sesion.fecha, tipo);
  if (!huecos) return false;
  var pool = sesion.tareas.slice(),
    resultado = [],
    draft = null;
  huecos.forEach(function (hueco) {
    var i = -1;
    for (var q = 0; q < pool.length; q++) {
      if (pool[q].slot === hueco[0]) {
        i = q;
        break;
      }
    }
    if (i >= 0) {
      var tarea = pool.splice(i, 1)[0];
      tarea.dur = hueco[1];
      var ejercicioBanco = BYID[tarea.bid];
      if (ejercicioBanco && !ejercicioBanco.ser && /^\d+ × /.test(tarea.carga || ""))
        tarea.carga = carga(tarea.dur, tarea.fic && tarea.fic.di);
      if (/^Continuo, \d+ min$/.test(tarea.carga || ""))
        tarea.carga = "Continuo, " + tarea.dur + " min";
      resultado.push(tarea);
    } else {
      var used = resultado.concat(pool).map(function (z) {
          return z.bid;
        }),
        principio = hueco[2] === "s" ? sesion.prSec || sesion.pr : sesion.prTarea || sesion.pr;
      var alternativas = club(
          candidates(hueco[0], equipo.e, principio, tipo).filter(function (ejercicio) {
            return used.indexOf(ejercicio.id) < 0;
          }),
        ),
        nx = null;
      if (alternativas.length)
        nx = fromBank(
          alternativas[hash(sesion.id + hueco[0] + resultado.length) % alternativas.length],
          hueco[0],
          hueco[1],
          principio,
        );
      if (!nx) {
        if (!draft) draft = makeDraft(equipo.id, sesion.fecha, tipo);
        var cand = draft.tareas.filter(function (d) {
          return d.slot === hueco[0] && used.indexOf(d.bid) < 0;
        });
        nx = cand[cand.length - 1];
      }
      if (nx) {
        nx = JSON.parse(JSON.stringify(nx));
        nx.k = uid();
        nx.dur = hueco[1];
        nx.dec = "pend";
        resultado.push(nx);
      }
    }
  });
  var ci = -1;
  for (var w = 0; w < resultado.length; w++) {
    if (resultado[w].slot === "cal") {
      ci = w;
      break;
    }
  }
  if (ci < 0) ci = resultado.length;
  Array.prototype.splice.apply(resultado, [ci, 0].concat(pool));
  sesion.tareas = resultado;
  sesion.v = EST_V;
  return true;
}
function ajustaTiro(sesion) {
  if (
    !sesion ||
    sesion.estado === "confirmada" ||
    sesion.fecha < today() ||
    !Array.isArray(sesion.tareas)
  )
    return false;
  var equipo = team(sesion.equipo);
  if (!equipo) return false;
  var prevQ = MODQ,
    cambiado = false;
  MODQ = equipo.mod || null;
  try {
    sesion.tareas.forEach(function (tarea, i) {
      var ejercicioBanco = BYID[tarea.bid];
      if (!ejercicioBanco || slotOk(tarea.slot, ejercicioBanco)) return;
      var used = sesion.tareas.map(function (z) {
          return z.bid;
        }),
        principio = tarea.prin || sesion.prTarea || sesion.pr;
      var alternativas = club(
        candidates(tarea.slot, equipo.e, principio, sesion.tipo).filter(function (ejercicio) {
          return used.indexOf(ejercicio.id) < 0;
        }),
      );
      if (!alternativas.length) return;
      var nuevaTarea = fromBank(
        alternativas[hash(sesion.id + tarea.slot + i) % alternativas.length],
        tarea.slot,
        tarea.dur,
        principio,
      );
      if (tarea.prin) nuevaTarea.prin = tarea.prin;
      sesion.tareas[i] = nuevaTarea;
      cambiado = true;
    });
  } finally {
    MODQ = prevQ;
  }
  return cambiado;
}
function ajustaTodas() {
  if (S.readOnly) return;
  Object.keys(S.sessions).forEach(function (id) {
    var sesion = JSON.parse(JSON.stringify(S.sessions[id]));
    var cambioAjuste = ajusta(sesion),
      cambioTiro = ajustaTiro(sesion);
    if (cambioAjuste || cambioTiro) {
      sesion.id = id;
      saveSession(sesion);
    }
  });
}
var CAL_MAX = 5;
function normaliza(sesion) {
  var cambiado = ajusta(sesion);
  (sesion.tareas || []).forEach(function (tarea) {
    if (tarea.slot === "cal" && (+tarea.dur || 0) > CAL_MAX) {
      var sobra = tarea.dur - CAL_MAX;
      tarea.dur = CAL_MAX;
      if (/^Continuo, \d+ min$/.test(tarea.carga || ""))
        tarea.carga = "Continuo, " + CAL_MAX + " min";
      var dest =
        sesion.tareas.filter(function (cadaTarea) {
          return cadaTarea.slot === "p2";
        })[0] ||
        sesion.tareas
          .filter(function (cadaTarea) {
            return cadaTarea.slot !== "cal";
          })
          .slice(-1)[0];
      if (dest) {
        dest.dur = (+dest.dur || 0) + sobra;
        if (/^\d+ × \d+′/.test(dest.carga || "")) {
          var ejercicioDestino = BYID[dest.bid];
          if (ejercicioDestino && !ejercicioDestino.ser)
            dest.carga = carga(dest.dur, dest.fic && dest.fic.di);
        }
      }
      cambiado = true;
    }
  });
  return cambiado;
}
var PROG = {
  act: [
    "Ritmo suave, buscando la técnica correcta.",
    "Más ritmo, sin perder precisión.",
    "Más velocidad de ejecución y menos tiempo para decidir.",
    "Máxima intensidad o en competición entre grupos.",
  ],
  p1: [
    "Toques libres, espacio amplio y oposición pasiva o poca presión.",
    "Oposición activa y máximo dos toques.",
    "Menos espacio o menos tiempo para jugar.",
    "Con la condición del principio: {regla}.",
  ],
  p2: [
    "Sin oposición o con oposición pasiva: automatizar la acción y la finalización.",
    "Oposición en inferioridad de los defensores.",
    "Oposición real en igualdad.",
    "Oposición real con la condición del principio: {regla}.",
  ],
  par: [
    "Regla obligatoria: {regla}.",
    "La regla ya no es obligatoria, pero puntúa doble.",
    "Partido libre: se comprueba si el principio aparece sin regla.",
  ],
  ana: [
    "Ritmo medio, cuidando la técnica y la orientación del cuerpo.",
    "Más velocidad de ejecución.",
    "A uno o dos toques y con la máxima precisión.",
    "Competición entre grupos.",
  ],
  abp: [
    "Sin oposición: aprender la rutina y el puesto de cada uno.",
    "Oposición pasiva.",
    "Oposición real: la defensa suma un punto si despeja o recupera.",
  ],
  fis: [
    "Intensidad media para coger el gesto.",
    "Intensidad alta.",
    "Máxima intensidad respetando las pausas.",
    "Máxima intensidad en competición.",
  ],
};
function seriesN(tarea) {
  var carga = String(tarea.carga || ""),
    m;
  if ((m = carga.match(/(\d+)\s*series?/i))) return +m[1];
  if ((m = carga.match(/(\d+)\s*×/))) return +m[1];
  if ((m = carga.match(/(\d+)\s*rep\w*\s+de\s+\d+/i))) return +m[1];
  return 1;
}
function esOleada(tarea) {
  var texto = [tarea.nombre, tarea.org, tarea.carga].join(" ");
  if (/oleada|relevo|cada (pareja|trío|grupo) realizar[áa] un ataque/i.test(texto)) return true;
  var carga = String(tarea.carga || "");
  return (
    /\d+\s*(rep\w*|series?)\b/i.test(carga) &&
    !/\d+\s*(rep\w*|series?)\s+de\s+\d+/i.test(carga) &&
    !/×/.test(carga)
  );
}
function progresion(tarea, sesion) {
  if (Array.isArray(tarea.prog) && tarea.prog.length)
    return tarea.prog.map(function (paso, i) {
      return { lab: "Serie " + (i + 1), txt: paso };
    });
  if (tarea.slot === "cal") return null;
  var series = seriesN(tarea);
  if (series < 2 || esOleada(tarea)) return null;
  var ejercicioBanco = BYID[tarea.bid];
  var clave =
    ejercicioBanco && ejercicioBanco.sinop && tarea.slot !== "act"
      ? "ana"
      : tarea.slot === "p1" || tarea.slot === "rue"
        ? "p1"
        : tarea.slot === "p2" || tarea.slot === "pri"
          ? "p2"
          : tarea.slot;
  var pasos = PROG[clave];
  if (!pasos) return null;
  var regla = REGLA[tarea.prin] || REGLA[sesion && (sesion.prTarea || sesion.pr)] || REGLA.jc,
    resultado = [];
  var numPasos = Math.min(series, pasos.length),
    base = Math.floor(series / numPasos),
    extra = series % numPasos,
    inicio = 1;
  for (var i = 0; i < numPasos; i++) {
    var posicion =
      numPasos === pasos.length ? i : Math.round((i * (pasos.length - 1)) / (numPasos - 1));
    var cantidad = base + (i < extra ? 1 : 0),
      fin = inicio + cantidad - 1;
    resultado.push({
      lab:
        cantidad === 1
          ? "Serie " + inicio
          : "Series " + inicio + (cantidad === 2 ? " y " : " a ") + fin,
      txt: pasos[posicion].replace("{regla}", regla),
    });
    inicio = fin + 1;
  }
  return resultado;
}
function progHtml(tarea, sesion) {
  var pasos = progresion(tarea, sesion);
  if (!pasos) return "";
  return (
    '<p><b>Progresión por series</b></p><ol class="prog">' +
    pasos
      .map(function (paso) {
        return "<li><span>" + esc(paso.lab) + ":</span> " + esc(paso.txt) + "</li>";
      })
      .join("") +
    "</ol>"
  );
}
