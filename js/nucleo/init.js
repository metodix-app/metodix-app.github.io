"use strict";

async function init() {
  var db = null,
    usuario = null;
  if (window.claude && typeof window.claude.use === "function") {
    temaClub("#0E1B3D", "#C9A227");
    try {
      var resultados = await Promise.all([
        window.claude.use("db"),
        window.claude.use("downloads"),
        window.claude.use("user"),
      ]);
      db = resultados[0];
      S.dl = resultados[1];
      usuario = resultados[2];
      S.user = usuario;
      if (usuario) {
        try {
          ME.owner = !!(await usuario.isOwner());
        } catch (e) {}
        try {
          ME.uid = await usuario.id();
        } catch (e) {}
        try {
          if ((await usuario.can("data.write")) === false) S.readOnly = true;
        } catch (e) {}
      }
    } catch (e) {}
  } else {
    var x = await sbInit();
    if (!x) return;
    await cargaClub();
    x.db.collection("partidos").onSnapshot(function (snap) {
      var mapa = {};
      snap.docs.forEach(function (d) {
        mapa[d.id] = Object.assign({ id: d.id }, d.data());
      });
      S.partidos = mapa;
      if (fichaDelEnlace()) abreFichaEnlace();
      else if (S.ready && S.view.name !== "partido") softRender();
    });
    if (CUENTA.admin) setTimeout(cargaAdmin, 1500);
    db = x.db;
    S.dl = x.dl;
    usuario = x.u;
    S.user = usuario;
    ME.owner = !!(await usuario.isOwner());
    ME.uid = await usuario.id();
    if (ME.owner) setTimeout(cargaInv, 2500);
    cargaFichas();
    miraMiBaja();
    if (ME.owner) setTimeout(cargaBajas, 2000);
    setTimeout(cargaProps, 1800);
  }
  if (!db) {
    ME.owner = true;
    loadLocal();
    S.ready = true;
    ajustaTodas();
    render();
    return;
  }
  S.db = db;
  var timer = setTimeout(function () {
    if (!S.ready) {
      S.ready = true;
      render();
    }
  }, 10000);
  var cargado = { ses: false, asig: false };
  function ready(clave) {
    cargado[clave] = true;
    if (!S.ready && cargado.ses && cargado.asig) {
      S.ready = true;
      clearTimeout(timer);
      if (S.role && !roleOk(S.role)) S.role = null;
      if (!S.role && !ME.owner && ME.teams.length === 1) S.role = ME.teams[0];
      render();
    } else if (S.ready) softRender();
  }
  function watchSes(ruta) {
    if (SUBS[ruta]) return;
    SUBS[ruta] = db.collection(ruta).onSnapshot(
      function (snap) {
        var mapa = {};
        snap.docs.forEach(function (d) {
          mapa[d.id] = Object.assign({}, d.data(), { id: d.id });
        });
        S.sesBy[ruta] = mapa;
        mergeSessions();
        ready("ses");
        setTimeout(ajustaTodas, 600);
      },
      function () {
        ready("ses");
      },
    );
  }
  function watchPlant(uid) {
    var ruta = "cuentas/" + uid + "/plantillas";
    if (SUBS[ruta]) return;
    SUBS[ruta] = db.collection(ruta).onSnapshot(
      function (snap) {
        var mapa = {};
        snap.docs.forEach(function (d) {
          mapa[d.id] = d.data();
        });
        S.pCoach[uid] = mapa;
        recomputePlant();
        if (S.ready) softRender();
      },
      function () {},
    );
  }
  db.doc("config/equipos").onSnapshot(
    function (snap) {
      S.config = snap.exists ? snap.data() || {} : {};
      if (S.ready) softRender();
    },
    function () {},
  );
  db.doc("config/asignaciones").onSnapshot(
    function (snap) {
      var d = snap.exists ? snap.data() || {} : {};
      S.asig = d.entrenadores || {};
      ME.teams = ME.uid ? S.asig[ME.uid] || [] : [];
      if (ME.owner) {
        Object.keys(S.asig).forEach(function (c) {
          watchSes(sesCol(c));
          watchPlant(c);
          evWatch("cuentas/" + c + "/evaluaciones");
        });
        askNames(Object.keys(S.asig));
      } else if (S.ready && S.role && !roleOk(S.role)) S.role = null;
      if (!ME.owner && S.ready && !S.role && ME.teams.length === 1) S.role = ME.teams[0];
      mergeSessions();
      ready("asig");
    },
    function () {
      ready("asig");
    },
  );
  if (ME.owner) {
    watchSes("sesiones");
    evWatch("privado/evaluaciones");
    db.doc("privado/plantillas").onSnapshot(
      function (snap) {
        S.pMaster = snap.exists ? snap.data() || {} : {};
        recomputePlant();
        if (S.ready) softRender();
      },
      function () {},
    );
    db.collection("solicitudes").onSnapshot(
      function (snap) {
        var mapa = {};
        snap.docs.forEach(function (d) {
          mapa[d.id] = d.data();
        });
        S.sol = mapa;
        askNames(Object.keys(mapa));
        if (S.ready) softRender();
      },
      function () {},
    );
  } else if (ME.uid) {
    watchSes(sesCol(ME.uid));
    watchPlant(ME.uid);
    evWatch("cuentas/" + ME.uid + "/evaluaciones");
    db.doc("solicitudes/" + ME.uid).onSnapshot(
      function (snap) {
        ME.solMine = snap.exists ? snap.data() : null;
        if (S.ready) softRender();
      },
      function () {},
    );
  } else {
    cargado.ses = true;
  }
}
var SUBS = {};
async function askNames(ids) {
  if (!S.user || !S.user.profiles) return;
  ids = ids.filter(function (idUsuario) {
    return !(idUsuario in S.names);
  });
  if (!ids.length) return;
  try {
    var perfiles = (await S.user.profiles(ids)) || {};
    ids.forEach(function (idUsuario) {
      S.names[idUsuario] = (perfiles[idUsuario] && perfiles[idUsuario].name) || "";
    });
    if (S.ready) softRender();
  } catch (e) {}
}
function who(uid) {
  return S.names[uid] || "Entrenador sin nombre (" + String(uid).slice(-5) + ")";
}
