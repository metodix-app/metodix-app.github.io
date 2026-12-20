"use strict";

/* ---------- Pantalla de acceso ---------- */

/* Colores: tema general de Metodix (azul Asturias, rojo Gijón y blanco) y tema de cada club */
function mezcla(color, otroColor, proporcion) {
  var valorA = parseInt(color.slice(1), 16),
    valorB = parseInt(otroColor.slice(1), 16);
  var rojo = Math.round(
      ((valorA >> 16) & 255) * (1 - proporcion) + ((valorB >> 16) & 255) * proporcion,
    ),
    verde = Math.round(
      ((valorA >> 8) & 255) * (1 - proporcion) + ((valorB >> 8) & 255) * proporcion,
    ),
    azul = Math.round((valorA & 255) * (1 - proporcion) + (valorB & 255) * proporcion);
  return "#" + ((1 << 24) + (rojo << 16) + (verde << 8) + azul).toString(16).slice(1);
}
function oscuro(color) {
  var numero = parseInt(color.slice(1), 16);
  return (
    0.299 * ((numero >> 16) & 255) + 0.587 * ((numero >> 8) & 255) + 0.114 * (numero & 255) < 150
  );
}
function aplicaTema(colorPrincipal, colorSecundario, stripe) {
  S.temaActual = [colorPrincipal, colorSecundario, stripe];
  var estilos = document.documentElement.style,
    fondo = oscuroOn() ? "#0F1522" : "#ffffff";
  if (oscuroOn() && oscuro(colorPrincipal))
    colorPrincipal = mezcla(colorPrincipal, "#ffffff", 0.42);
  estilos.setProperty("--green", colorPrincipal);
  estilos.setProperty("--green-deep", mezcla(colorPrincipal, "#000000", 0.2));
  estilos.setProperty("--green-soft", mezcla(colorPrincipal, fondo, 0.86));
  estilos.setProperty("--sky", colorSecundario);
  estilos.setProperty("--sky-deep", mezcla(colorSecundario, "#000000", 0.25));
  estilos.setProperty("--sky-soft", mezcla(colorSecundario, fondo, 0.84));
  var temaPrincipal = S.temaActual[0],
    temaSecundario = S.temaActual[1];
  estilos.setProperty(
    "--lg-1",
    oscuro(temaPrincipal)
      ? temaPrincipal
      : oscuro(temaSecundario || temaPrincipal)
        ? temaSecundario
        : mezcla(temaPrincipal, "#000000", 0.55),
  );
  estilos.setProperty("--lg-2", temaSecundario || "#C9A227");
  estilos.setProperty("--ok", colorPrincipal);
  estilos.setProperty("--ok-soft", mezcla(colorPrincipal, fondo, 0.86));
  estilos.setProperty("--on-green", oscuro(colorPrincipal) ? "#fff" : "#0E1B3D");
  estilos.setProperty(
    "--stripe",
    stripe ||
      "linear-gradient(90deg," +
        colorPrincipal +
        " 0%," +
        colorPrincipal +
        " 55%," +
        colorSecundario +
        " 55%," +
        colorSecundario +
        " 100%)",
  );
  estilos.setProperty(
    "--metal",
    "linear-gradient(115deg," +
      mezcla(colorPrincipal, fondo, 0.88) +
      " 0%," +
      mezcla(colorSecundario, fondo, 0.88) +
      " 60%," +
      (oscuroOn() ? "#141C2B" : "#F7F9F8") +
      " 100%)",
  );
  coloresBase(S.temaActual[0], S.temaActual[1], !!stripe);
}
/* Azul (color oscuro) y dorado (color de acento) de la interfaz: salen de los dos colores del club.
   Con el tema general de Metodix (pantalla de acceso) se quedan los de la hoja de estilos. */
var BASE_VARS = [
  "--navy",
  "--gold",
  "--gold-deep",
  "--gold-soft",
  "--on-gold",
  "--date-dk-1",
  "--date-dk-2",
  "--date-dk-sm",
];
/* Aclara un color manteniendo su tono (para las fechas en modo oscuro): el canal más alto llega a «tope». */
function aviva(color, tope) {
  var numero = parseInt(color.slice(1), 16),
    canales = [(numero >> 16) & 255, (numero >> 8) & 255, numero & 255],
    maximo = Math.max(canales[0], canales[1], canales[2], 1);
  if (maximo >= tope) return color;
  return (
    "#" +
    canales
      .map(function (canal) {
        return ("0" + Math.round((canal * tope) / maximo).toString(16)).slice(-2);
      })
      .join("")
  );
}
function coloresBase(colorPrincipal, colorSecundario, general) {
  var estilos = document.documentElement.style;
  if (general || !colorPrincipal) {
    BASE_VARS.forEach(function (variable) {
      estilos.removeProperty(variable);
    });
    return;
  }
  colorSecundario = colorSecundario || colorPrincipal;
  var colorOscuro = oscuro(colorPrincipal)
      ? colorPrincipal
      : oscuro(colorSecundario)
        ? colorSecundario
        : mezcla(colorPrincipal, "#000000", 0.55),
    acento = colorOscuro === colorSecundario ? colorPrincipal : colorSecundario;
  estilos.setProperty("--navy", colorOscuro);
  estilos.setProperty("--gold", acento);
  estilos.setProperty("--gold-deep", oscuro(acento) ? acento : mezcla(acento, "#000000", 0.3));
  estilos.setProperty("--gold-soft", mezcla(acento, "#ffffff", 0.75));
  estilos.setProperty("--on-gold", oscuro(acento) ? "#ffffff" : colorOscuro);
  estilos.setProperty("--date-dk-1", aviva(colorOscuro, 154));
  estilos.setProperty("--date-dk-2", aviva(colorOscuro, 190));
  estilos.setProperty("--date-dk-sm", mezcla(acento, "#ffffff", 0.45));
}
var CELESTE = "#3E9FD8",
  GRANATE = "#7B1E30",
  AMARILLO = "#F2C230";
function temaMetodix() {
  document.body.classList.add("brand");
  aplicaTema(
    GRANATE,
    CELESTE,
    "linear-gradient(90deg," +
      CELESTE +
      " 0 33.3%," +
      AMARILLO +
      " 33.3% 66.6%," +
      GRANATE +
      " 66.6% 100%)",
  );
}
function temaClub(colorPrincipal, colorSecundario) {
  document.body.classList.remove("brand");
  aplicaTema(colorPrincipal || "#0E1B3D", colorSecundario || "#C9A227");
}

function vLogin(modo, mensaje) {
  var html =
    '<header class="band"><div class="inner"><img src="favicon.svg" alt="" width="54" height="54" style="border-radius:13px;flex:none"><h1 style="margin-right:auto"><span class="mx-a">Meto</span><span class="mx-b">dix</span><small>Metodología y sesiones de fútbol formativo</small></h1></div></header>' +
    '<main class="inner" style="max-width:460px"><div class="card" style="margin-top:28px"><div class="brand-flag" aria-hidden="true"><i style="background:' +
    CELESTE +
    '"></i><i style="background:' +
    AMARILLO +
    '"></i><i style="background:' +
    GRANATE +
    '"></i></div><form id="acceso" class="edit" data-modo="' +
    modo +
    '">';
  if (modo === "entrar") {
    html +=
      '<h2 style="font:700 26px/1.1 var(--display)">Entrar</h2>' +
      '<div class="field"><label for="ac-email">Correo electrónico</label><input id="ac-email" type="email" autocomplete="email" required></div>' +
      '<div class="field"><label for="ac-pass">Contraseña</label><input id="ac-pass" type="password" autocomplete="current-password" required minlength="6"></div>' +
      '<button class="btn" type="submit">Entrar</button>' +
      '<div class="row" style="justify-content:space-between"><button type="button" class="btn ghost small" data-acc="registro">Crear cuenta</button><button type="button" class="btn ghost small" data-acc="olvido">He olvidado la contraseña</button></div>';
  } else if (modo === "registro") {
    html +=
      '<h2 style="font:700 26px/1.1 var(--display)">Crear cuenta</h2>' +
      '<p class="note">Necesitas el código de tu club. Te lo da la coordinación.</p>' +
      '<div class="field"><label for="ac-nombre">Nombre y apellidos</label><input id="ac-nombre" autocomplete="name" required></div>' +
      '<div class="field"><label for="ac-codigo">Código del club</label><input id="ac-codigo" autocapitalize="characters" required></div>' +
      '<div class="field"><label for="ac-email">Correo electrónico</label><input id="ac-email" type="email" autocomplete="email" required></div>' +
      '<div class="field"><label for="ac-pass">Contraseña (mínimo 6 caracteres)</label><input id="ac-pass" type="password" autocomplete="new-password" required minlength="6"></div>' +
      '<button class="btn" type="submit">Crear cuenta</button>' +
      '<button type="button" class="btn ghost small" data-acc="entrar">Ya tengo cuenta</button>';
  } else if (modo === "club") {
    html +=
      '<h2 style="font:700 26px/1.1 var(--display)">Únete a tu club</h2>' +
      '<p class="note">Tu cuenta todavía no está en ningún club. Escribe el código que te ha dado la coordinación.</p>' +
      '<div class="field"><label for="ac-nombre">Nombre y apellidos</label><input id="ac-nombre" autocomplete="name"></div>' +
      '<div class="field"><label for="ac-codigo">Código del club</label><input id="ac-codigo" autocapitalize="characters" required></div>' +
      '<button class="btn" type="submit">Unirme</button>' +
      '<button type="button" class="btn ghost small" data-acc="salir">Salir</button>';
  } else if (modo === "olvido") {
    html +=
      '<h2 style="font:700 26px/1.1 var(--display)">Recuperar contraseña</h2>' +
      '<p class="note">Te enviaremos un correo con un enlace para poner una contraseña nueva.</p>' +
      '<div class="field"><label for="ac-email">Correo electrónico</label><input id="ac-email" type="email" autocomplete="email" required></div>' +
      '<button class="btn" type="submit">Enviar enlace</button>' +
      '<button type="button" class="btn ghost small" data-acc="entrar">Volver</button>';
  } else if (modo === "bienvenida") {
    html +=
      '<h2 style="font:700 26px/1.1 var(--display)">Bienvenido a ' +
      esc((CUENTA && CUENTA.club) || "tu club") +
      "</h2>" +
      '<p class="note">La coordinación te ha dado de alta. Para terminar, escribe tu nombre y elige una contraseña: con ella entrarás las próximas veces.</p>' +
      '<div class="field"><label for="ac-nombre">Nombre y apellidos</label><input id="ac-nombre" autocomplete="name" value="' +
      esc((CUENTA && CUENTA.nombre) || "") +
      '" required></div>' +
      '<div class="field"><label for="ac-pass">Contraseña (mínimo 6 caracteres)</label><input id="ac-pass" type="password" autocomplete="new-password" required minlength="6"></div>' +
      '<button class="btn" type="submit">Entrar en la plataforma</button>';
  } else if (modo === "nueva") {
    html +=
      '<h2 style="font:700 26px/1.1 var(--display)">Nueva contraseña</h2>' +
      '<div class="field"><label for="ac-pass">Contraseña nueva (mínimo 6 caracteres)</label><input id="ac-pass" type="password" autocomplete="new-password" required minlength="6"></div>' +
      '<button class="btn" type="submit">Guardar</button>';
  }
  if (mensaje) html += '<p class="banner" role="status">' + esc(mensaje) + "</p>";
  return html + '</form></div><p class="brand-foot">Hecho en Asturias</p></main>';
}
function acceso(modo, mensaje) {
  if (modo !== "bienvenida") temaMetodix();
  S.ready = true;
  S.acceso = modo;
  S.accesoMsg = mensaje || "";
  app.innerHTML = vLogin(modo, mensaje);
}

document.addEventListener("click", function (e) {
  var b = e.target.closest("[data-acc]");
  if (!b || !SB) return;
  var m = b.dataset.acc;
  if (m === "salir") {
    SB.auth.signOut().then(function () {
      location.reload();
    });
    return;
  }
  acceso(m);
});
document.addEventListener("submit", async function (e) {
  if (e.target.id !== "acceso" || !SB) return;
  e.preventDefault();
  var f = e.target,
    modo = f.dataset.modo,
    btn = f.querySelector("button[type=submit]");
  function v(id) {
    var el = document.getElementById(id);
    return el ? el.value.trim() : "";
  }
  btn.disabled = true;
  try {
    if (modo === "entrar") {
      var r = await SB.auth.signInWithPassword({
        email: v("ac-email"),
        password: document.getElementById("ac-pass").value,
      });
      if (r.error) throw r.error;
      location.reload();
    } else if (modo === "registro") {
      var r2 = await SB.auth.signUp({
        email: v("ac-email"),
        password: document.getElementById("ac-pass").value,
        options: {
          data: { nombre: v("ac-nombre"), codigo: v("ac-codigo").toUpperCase() },
          emailRedirectTo: location.origin + location.pathname,
        },
      });
      if (r2.error) throw r2.error;
      if (r2.data.session) {
        location.reload();
      } else
        acceso(
          "entrar",
          "Te hemos enviado un correo para confirmar tu cuenta. Ábrelo, pulsa el enlace y después entra aquí con tu correo y contraseña.",
        );
    } else if (modo === "club") {
      var r3 = await SB.rpc("unirse_club", { codigo: v("ac-codigo"), nombre: v("ac-nombre") });
      if (r3.error) throw r3.error;
      location.reload();
    } else if (modo === "olvido") {
      var r4 = await SB.auth.resetPasswordForEmail(v("ac-email"), {
        redirectTo: location.origin + location.pathname,
      });
      if (r4.error) throw r4.error;
      acceso("entrar", "Si ese correo tiene cuenta, te llegará un enlace en unos minutos.");
    } else if (modo === "bienvenida") {
      var r6 = await SB.auth.updateUser({
        password: document.getElementById("ac-pass").value,
        data: { sinClave: false },
      });
      if (r6.error) throw r6.error;
      await SB.rpc("cambiar_nombre", { n: v("ac-nombre") });
      location.hash = "";
      location.reload();
    } else if (modo === "nueva") {
      var r5 = await SB.auth.updateUser({ password: document.getElementById("ac-pass").value });
      if (r5.error) throw r5.error;
      location.hash = "";
      location.reload();
    }
  } catch (err) {
    var m = (err && err.message) || "Algo ha fallado.";
    if (/Invalid login/i.test(m)) m = "Correo o contraseña incorrectos.";
    else if (/Email not confirmed/i.test(m))
      m = "Todavía no has confirmado tu correo. Revisa tu bandeja de entrada (y la de spam).";
    else if (/already registered/i.test(m)) m = "Ya hay una cuenta con ese correo. Entra con ella.";
    else if (/rate limit/i.test(m))
      m = "Se han enviado demasiados correos en poco tiempo. Prueba de nuevo dentro de un rato.";
    var p = f.querySelector(".banner");
    if (!p) {
      p = document.createElement("p");
      p.className = "banner";
      f.appendChild(p);
    }
    p.textContent = m;
    btn.disabled = false;
  }
});

/* Devuelve {db, dl, u} si hay sesión y club; si no, muestra la pantalla de acceso y devuelve null */
async function sbInit() {
  aplicaApariencia();
  if (!window.supabase) {
    acceso(
      "entrar",
      "No se ha podido cargar la conexión. Comprueba tu internet y recarga la página.",
    );
    return null;
  }
  SB = window.supabase.createClient(SB_URL, SB_KEY, {
    auth: { flowType: "implicit", detectSessionInUrl: true, persistSession: true },
  });
  if (/type=recovery/.test(location.hash)) {
    await new Promise(function (r) {
      setTimeout(r, 400);
    });
    acceso("nueva");
    return null;
  }
  var sesion = (await SB.auth.getSession()).data.session;
  if (!sesion) {
    acceso("entrar");
    return null;
  }
  var uid = sesion.user.id,
    metadatos = sesion.user.user_metadata || {};
  S.email = sesion.user.email || "";
  var invitacion = await SB.rpc("aceptar_invitacion");
  var invClub =
    !invitacion.error && invitacion.data && invitacion.data.club_id
      ? invitacion.data.club_id
      : null;
  var lista = (await SB.rpc("mis_clubes")).data || [];
  if (!lista.length && metadatos.codigo) {
    var union = await SB.rpc("unirse_club", {
      codigo: metadatos.codigo,
      nombre: metadatos.nombre || "",
    });
    if (!union.error) lista = (await SB.rpc("mis_clubes")).data || [];
  }
  if (!lista.length) {
    acceso("club");
    return null;
  }
  S.misClubes = lista;
  var pref = invClub;
  try {
    pref = pref || localStorage.getItem("metodix-club");
  } catch (e) {}
  var enlace = fichaDelEnlace();
  if (
    enlace &&
    lista.some(function (club) {
      return club.club_id === enlace.club;
    })
  )
    pref = enlace.club;
  CUENTA =
    lista.find(function (club) {
      return club.club_id === pref;
    }) || lista[0];
  try {
    localStorage.setItem("metodix-club", CUENTA.club_id);
  } catch (e) {}
  if (invClub && metadatos.sinClave) S.bienvenida = true;
  if (S.bienvenida || (sesion.user.user_metadata || {}).sinClave) {
    S.clubName = CUENTA.club;
    acceso("bienvenida");
    temaClub(CUENTA.color1, CUENTA.color2);
    return null;
  }
  S.clubName = CUENTA.club;
  temaClub(CUENTA.color1, CUENTA.color2);
  return { db: sbDb(SB, CUENTA.club_id), dl: sbDownloads, u: sbUser(SB, uid) };
}
