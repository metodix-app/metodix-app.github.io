"use strict";

/* ================= MENÚ DE USUARIO: perfil, clubes, apariencia ================= */
S.misClubes = [];
S.email = "";
function oscuroOn() {
  try {
    return localStorage.getItem("metodix-tema") === "oscuro";
  } catch (e) {
    return false;
  }
}
function aplicaApariencia() {
  document.body.classList.toggle("oscuro", oscuroOn());
  if (S.temaActual) aplicaTema.apply(null, S.temaActual);
}
function iniciales(nombre) {
  var partes = String(nombre || "?")
    .trim()
    .split(/\s+/);
  return ((partes[0] || "?")[0] + (partes[1] ? partes[1][0] : "")).toUpperCase();
}
function rolTxt(rol) {
  return rol === "coord" ? "Coordinación" : "Entrenador";
}
function vMenu() {
  var cuenta = CUENTA || {};
  var html =
    '<div class="um-panel" role="dialog" aria-label="Mi cuenta">' +
    '<div class="um-sec" style="display:flex;gap:12px;align-items:center"><span class="um-av big">' +
    esc(iniciales(cuenta.nombre)) +
    "</span><span><b>" +
    esc(cuenta.nombre || "Sin nombre") +
    '</b><br><span class="isub">' +
    esc(S.email) +
    "</span></span></div>";
  html +=
    '<div class="um-sec"><b class="um-h">Mis clubes</b>' +
    S.misClubes
      .map(function (club) {
        var esActivo = club.club_id === cuenta.club_id;
        return (
          '<button type="button" class="um-club' +
          (esActivo ? " on" : "") +
          '" data-um="club" data-id="' +
          esc(club.club_id) +
          '"' +
          (esActivo ? ' aria-current="true"' : "") +
          ">" +
          (club.escudo
            ? '<img src="' + club.escudo + '" alt="">'
            : '<span class="um-sw" style="background:linear-gradient(135deg,' +
              esc(club.color1) +
              " 50%," +
              esc(club.color2) +
              ' 50%)"></span>') +
          "<span><b>" +
          esc(club.club) +
          '</b><br><span class="isub">' +
          rolTxt(club.rol) +
          (esActivo ? " · ahora" : "") +
          "</span></span></button>"
        );
      })
      .join("") +
    '<div class="row" style="margin-top:6px"><input id="um-cod" placeholder="Código de otro club" autocapitalize="characters" style="flex:1;min-width:0"><button type="button" class="btn small" data-um="unirse">Unirme</button></div></div>';
  html +=
    '<div class="um-sec"><b class="um-h">Apariencia</b><div class="row"><button type="button" class="chip" data-um="claro" aria-pressed="' +
    !oscuroOn() +
    '">Claro</button><button type="button" class="chip" data-um="oscuro" aria-pressed="' +
    oscuroOn() +
    '">Oscuro</button></div></div>';
  html +=
    '<div class="um-sec"><b class="um-h">Mi perfil</b>' +
    '<div class="field"><label for="um-nom">Nombre y apellidos</label><div class="row"><input id="um-nom" value="' +
    esc(cuenta.nombre || "") +
    '" style="flex:1;min-width:0"><button type="button" class="btn ghost small" data-um="nombre">Guardar</button></div></div>' +
    '<div class="field"><label for="um-pass">Nueva contraseña</label><div class="row"><input id="um-pass" type="password" autocomplete="new-password" minlength="6" style="flex:1;min-width:0"><button type="button" class="btn ghost small" data-um="pass">Cambiar</button></div></div></div>';
  html +=
    '<div class="um-sec row" style="justify-content:space-between">' +
    (S.misClubes.length > 1
      ? '<button type="button" class="btn ghost small" data-um="dejar">Salir de este club</button>'
      : "<span></span>") +
    '<button type="button" class="btn danger small" data-acc="salir">Cerrar sesión</button></div></div>';
  return html;
}
function abreMenu() {
  var menu = document.getElementById("userMenu");
  if (!menu) {
    menu = document.createElement("div");
    menu.id = "userMenu";
    document.body.appendChild(menu);
  }
  if (menu.innerHTML) {
    menu.innerHTML = "";
    return;
  }
  menu.innerHTML = '<div class="um-back" data-um="cerrar"></div>' + vMenu();
}
function cierraMenu() {
  var menu = document.getElementById("userMenu");
  if (menu) menu.innerHTML = "";
}
function refrescaMenu() {
  var menu = document.getElementById("userMenu");
  if (menu && menu.innerHTML)
    menu.innerHTML = '<div class="um-back" data-um="cerrar"></div>' + vMenu();
}
document.addEventListener("keydown", function (e) {
  if (e.key === "Escape") cierraMenu();
});
document.addEventListener("click", async function (e) {
  var b = e.target.closest("[data-um]");
  if (!b) return;
  var a = b.dataset.um;
  if (a === "abrir") {
    abreMenu();
    return;
  }
  if (a === "cerrar") {
    cierraMenu();
    return;
  }
  if (a === "claro" || a === "oscuro") {
    try {
      localStorage.setItem("metodix-tema", a);
    } catch (err) {}
    aplicaApariencia();
    refrescaMenu();
    return;
  }
  if (!SB) return;
  if (a === "club") {
    if (b.dataset.id === CUENTA.club_id) {
      cierraMenu();
      return;
    }
    try {
      localStorage.setItem("metodix-club", b.dataset.id);
      localStorage.removeItem(LS + "-rol");
    } catch (err) {}
    location.reload();
    return;
  }
  b.disabled = true;
  try {
    if (a === "unirse") {
      var cod = document.getElementById("um-cod").value.trim();
      if (!cod) {
        toast("Escribe el código del club.");
        b.disabled = false;
        return;
      }
      var r = await SB.rpc("unirse_club", { codigo: cod, nombre: CUENTA.nombre || "" });
      if (r.error) throw r.error;
      try {
        localStorage.setItem("metodix-club", r.data.club_id);
        localStorage.removeItem(LS + "-rol");
      } catch (err) {}
      toast("Te has unido a " + r.data.club);
      setTimeout(function () {
        location.reload();
      }, 700);
    } else if (a === "nombre") {
      var n = document.getElementById("um-nom").value.trim();
      if (!n) {
        toast("Escribe tu nombre.");
        b.disabled = false;
        return;
      }
      var r2 = await SB.rpc("cambiar_nombre", { n: n });
      if (r2.error) throw r2.error;
      CUENTA.nombre = n;
      S.misClubes.forEach(function (x) {
        x.nombre = n;
      });
      toast("Nombre guardado");
      refrescaMenu();
      softRender();
    } else if (a === "pass") {
      var p = document.getElementById("um-pass").value;
      if (p.length < 6) {
        toast("La contraseña necesita al menos 6 caracteres.");
        b.disabled = false;
        return;
      }
      var r3 = await SB.auth.updateUser({ password: p });
      if (r3.error) throw r3.error;
      document.getElementById("um-pass").value = "";
      toast("Contraseña cambiada");
    } else if (a === "dejar") {
      var r4 = await SB.rpc("salir_club", { c: CUENTA.club_id });
      if (r4.error) throw r4.error;
      try {
        localStorage.removeItem("metodix-club");
        localStorage.removeItem(LS + "-rol");
      } catch (err) {}
      location.reload();
    }
  } catch (err) {
    var m = (err && err.message) || "";
    toast(
      /no válido/i.test(m)
        ? "Ese código no corresponde a ningún club."
        : /único/i.test(m)
          ? m + "."
          : "No se ha podido completar: " + m,
    );
  }
  b.disabled = false;
});
