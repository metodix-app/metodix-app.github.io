"use strict";

/* ================= ESTADO Y DATOS ================= */
var LS = "cima-sesiones-v1";
var S = {
  ready: false,
  db: null,
  dl: null,
  user: null,
  sessions: {},
  config: {},
  plant: {},
  pMaster: {},
  pCoach: {},
  sesBy: {},
  src: {},
  asig: {},
  sol: {},
  names: {},
  view: { name: "home" },
  role: null,
  week: null,
  readOnly: false,
};
var ME = { uid: null, owner: false, teams: [], asigOk: false, solMine: null };
function coachesOf(idEquipo) {
  return Object.keys(S.asig).filter(function (usuario) {
    return (S.asig[usuario] || []).indexOf(idEquipo) >= 0;
  });
}
function myTeams() {
  return ME.owner
    ? TEAMS
    : TEAMS.filter(function (equipo) {
        return ME.teams.indexOf(equipo.id) >= 0;
      });
}
function sesCol(usuario) {
  return "cuentas/" + usuario + "/sesiones";
}
function roleOk(rol) {
  if (rol === "admin") return !!(SB && CUENTA && CUENTA.admin);
  return rol === "coord"
    ? ME.owner
    : myTeams().some(function (equipo) {
        return equipo.id === rol;
      });
}
function mergeSessions() {
  var sesiones = {},
    origen = {};
  Object.keys(S.sesBy).forEach(function (ruta) {
    var grupo = S.sesBy[ruta] || {};
    Object.keys(grupo).forEach(function (id) {
      var sesion = grupo[id];
      if (!sesiones[id] || (sesion.actualizado || 0) > (sesiones[id].actualizado || 0)) {
        sesiones[id] = sesion;
        origen[id] = ruta;
      }
    });
  });
  if (!ME.owner) {
    Object.keys(sesiones).forEach(function (id) {
      if (ME.teams.indexOf(sesiones[id].equipo) < 0) delete sesiones[id];
    });
  }
  S.sessions = sesiones;
  S.src = origen;
}
try {
  var r0 = localStorage.getItem(LS + "-rol");
  if (
    r0 &&
    (r0 === "coord" ||
      TEAMS.some(function (t) {
        return t.id === r0;
      }))
  )
    S.role = r0;
} catch (e) {}
(function () {
  var t = today(),
    d = pdate(t).getDay();
  S.week = monday(d === 0 || d === 6 ? addDays(t, 2) : t);
})();
var app = document.getElementById("app");

function saveLocal() {
  try {
    localStorage.setItem(
      LS,
      JSON.stringify({
        sessions: S.sessions,
        config: S.config,
        plant: S.plant,
        ev: (S.evBy && S.evBy.local) || {},
      }),
    );
  } catch (e) {}
}
function loadLocal() {
  try {
    var datos = JSON.parse(localStorage.getItem(LS) || "{}");
    S.sessions = datos.sessions || {};
    S.config = datos.config || {};
    S.plant = datos.plant || null;
    S.evBy = { local: datos.ev || {} };
    evMerge();
  } catch (e) {}
}
function clean(sesion) {
  var copia = JSON.parse(JSON.stringify(sesion));
  delete copia.id;
  delete copia.virtual;
  return copia;
}
async function saveSession(sesion) {
  sesion.virtual = false;
  sesion.actualizado = Date.now();
  S.sessions[sesion.id] = sesion;
  if (!S.db) {
    saveLocal();
    return;
  }
  var paths = [];
  if (!ME.owner) {
    if (!ME.uid || ME.teams.indexOf(sesion.equipo) < 0) {
      toast("No tienes acceso a este equipo.");
      return;
    }
    paths = [sesCol(ME.uid)];
  } else {
    paths = coachesOf(sesion.equipo).map(sesCol);
    if (!paths.length) paths = ["sesiones"];
  }
  try {
    for (var i = 0; i < paths.length; i++) {
      await S.db.collection(paths[i]).doc(sesion.id).set(clean(sesion));
      (S.sesBy[paths[i]] = S.sesBy[paths[i]] || {})[sesion.id] = sesion;
    }
    S.src[sesion.id] = paths[0];
  } catch (e) {
    toast(
      e && e.code === "invalid_argument"
        ? "Tu acceso es de solo lectura: no se ha guardado."
        : "No se ha podido guardar. Comprueba la conexión.",
    );
  }
}
async function saveConfig() {
  if (!S.db) {
    saveLocal();
    return;
  }
  if (!ME.owner) return;
  try {
    await S.db.doc("config/equipos").set(JSON.parse(JSON.stringify(S.config)));
  } catch (e) {
    toast("No se ha podido guardar la configuración.");
  }
}
function editing() {
  var activo = document.activeElement;
  return activo && app.contains(activo) && /^(INPUT|TEXTAREA|SELECT)$/.test(activo.tagName);
}
var pendingRender = false;
function softRender() {
  if (editing()) {
    pendingRender = true;
    return;
  }
  render();
}
document.addEventListener("focusout", function () {
  setTimeout(function () {
    if (pendingRender && !editing()) {
      pendingRender = false;
      render();
    }
  }, 50);
});
