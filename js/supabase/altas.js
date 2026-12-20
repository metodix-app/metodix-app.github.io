"use strict";

/* ---------- Altas de entrenadores por correo (solo web propia, solo coordinación) ---------- */
S.inv = [];
async function cargaInv() {
  if (!SB || !ME.owner) return;
  var respuesta = await SB.from("invitaciones")
    .select("*")
    .order("created_at", { ascending: false });
  if (respuesta.error) return;
  S.inv = respuesta.data || [];
  var pend = S.inv.filter(function (invitacion) {
    return invitacion.user_id && !invitacion.sincronizada;
  });
  for (var i = 0; i < pend.length; i++) {
    try {
      await darEquipo(pend[i].user_id, pend[i].equipo);
      await SB.from("invitaciones")
        .update({ sincronizada: true })
        .eq("club_id", pend[i].club_id)
        .eq("email", pend[i].email);
      pend[i].sincronizada = true;
    } catch (e) {}
  }
  askNames(
    S.inv
      .filter(function (invitacion) {
        return invitacion.user_id;
      })
      .map(function (invitacion) {
        return invitacion.user_id;
      }),
  );
  if (S.ready) softRender();
}
function vAltas() {
  if (!SB || !ME.owner) return "";
  var html =
    '<div class="card" style="display:grid;gap:10px;margin-top:10px"><b style="font:700 19px/1.1 var(--display)">Dar de alta a un entrenador</b>' +
    '<p class="note" style="margin:0">Le llegará un correo con un enlace. Al abrirlo entra directamente con su equipo asignado y elige su contraseña.</p>' +
    '<div class="grid2" style="margin-top:0"><div class="field"><label for="inv-nombre">Nombre y apellidos</label><input id="inv-nombre" autocomplete="off"></div>' +
    '<div class="field"><label for="inv-email">Correo electrónico</label><input id="inv-email" type="email" autocomplete="off"></div></div>' +
    '<div class="row" style="align-items:end"><div class="field" style="flex:1;min-width:200px"><label for="inv-eq">Equipo</label><select id="inv-eq">' +
    TEAMS.map(function (equipo) {
      return '<option value="' + equipo.id + '">' + esc(equipo.n) + "</option>";
    }).join("") +
    "</select></div>" +
    '<button type="button" class="btn" data-inv="enviar">Dar de alta y enviar correo</button></div>';
  var pend = S.inv.filter(function (invitacion) {
    return !invitacion.user_id;
  });
  if (pend.length)
    html +=
      '<div style="display:grid;gap:6px;margin-top:4px"><b style="font:600 15px/1.2 var(--display)">Pendientes de entrar</b>' +
      pend
        .map(function (invitacion) {
          var equipoInvitacion = team(invitacion.equipo);
          return (
            '<div class="row" style="justify-content:space-between;border-top:1px dashed var(--line);padding-top:6px"><span><b>' +
            esc(invitacion.nombre || invitacion.email) +
            "</b> · " +
            esc(invitacion.email) +
            " · " +
            esc(equipoInvitacion ? equipoInvitacion.n : invitacion.equipo) +
            "</span>" +
            '<span class="row"><button type="button" class="btn ghost small" data-inv="reenviar" data-e="' +
            esc(invitacion.email) +
            '">Reenviar correo</button><button type="button" class="btn danger small" data-inv="borrar" data-e="' +
            esc(invitacion.email) +
            '">Anular</button></span></div>'
          );
        })
        .join("") +
      "</div>";
  return html + "</div>";
}
async function mandaEnlace(email, nombre) {
  var respuesta = await SB.auth.signInWithOtp({
    email: email,
    options: {
      shouldCreateUser: true,
      emailRedirectTo: location.origin + location.pathname,
      data: { nombre: nombre || "", sinClave: true },
    },
  });
  if (respuesta.error) throw respuesta.error;
}
document.addEventListener("click", async function (e) {
  var b = e.target.closest("[data-inv]");
  if (!b || !SB || !ME.owner) return;
  var a = b.dataset.inv;
  b.disabled = true;
  try {
    if (a === "enviar") {
      var nombre = document.getElementById("inv-nombre").value.trim();
      var email = document.getElementById("inv-email").value.trim().toLowerCase();
      var eq = document.getElementById("inv-eq").value;
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
        toast("Escribe un correo válido.");
        b.disabled = false;
        return;
      }
      var r = await SB.from("invitaciones").upsert({
        club_id: CUENTA.club_id,
        email: email,
        nombre: nombre,
        equipo: eq,
        user_id: null,
        sincronizada: false,
      });
      if (r.error) throw r.error;
      await mandaEnlace(email, nombre);
      toast("Alta hecha. Le hemos enviado el correo a " + email);
      await cargaInv();
    } else if (a === "reenviar") {
      await mandaEnlace(b.dataset.e, "");
      toast("Correo reenviado");
    } else if (a === "borrar") {
      var r2 = await SB.from("invitaciones")
        .delete()
        .eq("club_id", CUENTA.club_id)
        .eq("email", b.dataset.e);
      if (r2.error) throw r2.error;
      toast("Alta anulada");
      await cargaInv();
    }
  } catch (err) {
    var m = (err && err.message) || "";
    toast(
      /rate limit/i.test(m)
        ? "Se han enviado demasiados correos seguidos. Espera un rato y pulsa «Reenviar correo»."
        : "No se ha podido completar: " + m,
    );
    if (a === "enviar") await cargaInv();
  }
  b.disabled = false;
});
