"use strict";

/* ================= MULTICLUB: configuración del club y banco desde Supabase ================= */
S.ejRevision = [];
S.clubes = [];
S.aprops = [];
S.adminOk = false;
async function firmaImgs(rows) {
  var need = {};
  rows.forEach(function (r) {
    var d = r.data;
    if (r.club_id && d && d.img && /^img\//.test(d.img))
      (need[r.club_id + "/" + d.img.slice(4)] = need[r.club_id + "/" + d.img.slice(4)] || []).push(
        d,
      );
  });
  var rutas = Object.keys(need);
  if (!rutas.length) return;
  for (var i = 0; i < rutas.length; i += 500) {
    try {
      var r = await SB.storage.from("ejercicios").createSignedUrls(rutas.slice(i, i + 500), 604800);
      (r.data || []).forEach(function (firma) {
        if (firma.signedUrl && need[firma.path])
          need[firma.path].forEach(function (d) {
            d.img = firma.signedUrl;
          });
      });
    } catch (e) {}
  }
}
function rehaceBanco(rows) {
  var visibles = rows.filter(function (fila) {
    return fila.estado === "publicado" && (!fila.club_id || fila.club_id === CUENTA.club_id);
  });
  S.ejRevision = rows.filter(function (fila) {
    return fila.estado === "revision";
  });
  function grupo(g) {
    return visibles
      .filter(function (fila) {
        return fila.grupo === g;
      })
      .map(function (fila) {
        return fila.data;
      });
  }
  BANK = visibles.map(function (fila) {
    var datos = fila.data;
    if (fila.club_id) datos.soloClub = 1;
    return datos;
  });
  DRIVE = grupo("drive");
  MF = grupo("mf");
  SALA = grupo("sala");
  F11 = grupo("f11");
  BANK.forEach(function (ejercicio) {
    ejercicio.mod = modOf(ejercicio);
  });
  BYID = {};
  BANK.forEach(function (ejercicio) {
    BYID[ejercicio.id] = ejercicio;
  });
}
async function cargaClub() {
  var respuestaClub = await SB.from("docs")
    .select("data")
    .eq("club_id", CUENTA.club_id)
    .eq("path", "config/club")
    .maybeSingle();
  var respuestaGeneral = await SB.from("config_general")
    .select("data")
    .eq("id", "general")
    .maybeSingle();
  var configClub = (respuestaClub.data && respuestaClub.data.data) || {},
    configGeneral = (respuestaGeneral.data && respuestaGeneral.data.data) || {};
  TEAMS =
    configClub.teams && configClub.teams.length ? configClub.teams : configGeneral.teams || [];
  MESOS = configClub.mesos && configClub.mesos.length ? configClub.mesos : [];
  S.cfgClub = configClub;
  S.mesosGen = configGeneral.mesos || [];
  var rows = [],
    from = 0;
  for (;;) {
    var respuesta = await SB.from("ejercicios")
      .select("id,club_id,grupo,orden,estado,propuesta,data")
      .order("orden")
      .order("created_at")
      .range(from, from + 999);
    if (respuesta.error) break;
    rows = rows.concat(respuesta.data || []);
    if ((respuesta.data || []).length < 1000) break;
    from += 1000;
  }
  await firmaImgs(rows);
  rehaceBanco(rows);
  try {
    var rolGuardado = localStorage.getItem(LS + "-rol");
    if (
      rolGuardado &&
      (rolGuardado === "coord" ||
        (rolGuardado === "admin" && CUENTA.admin) ||
        TEAMS.some(function (equipo) {
          return equipo.id === rolGuardado;
        }))
    )
      S.role = rolGuardado;
  } catch (e) {}
}
