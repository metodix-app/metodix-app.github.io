"use strict";

/* ---------- PDF de fichas (con los apuntes de quien descarga) ---------- */
function rgb(hex, porDefecto) {
  var numero = parseInt(String(hex || porDefecto).slice(1), 16);
  return isNaN(numero)
    ? rgb(porDefecto, "#000000")
    : [(numero >> 16) & 255, (numero >> 8) & 255, numero & 255];
}
function pdfLimpio(texto) {
  return String(texto == null ? "" : texto)
    .replace(/[′’‘]/g, "'")
    .replace(/[“”«»]/g, '"')
    .replace(/→/g, "->")
    .replace(/[–—]/g, "-")
    .replace(/…/g, "...")
    .replace(/[^\x00-\xFF]/g, "");
}
async function fichasPdf(lista) {
  var JsPDF = (await loadJsPdf()).jsPDF,
    doc = new JsPDF({ unit: "mm", format: "a4" });
  var colorPrincipal = rgb(CUENTA && CUENTA.color1, "#0E1B3D"),
    colorSecundario = rgb(CUENTA && CUENTA.color2, "#C9A227"),
    oscuro1 =
      0.299 * colorPrincipal[0] + 0.587 * colorPrincipal[1] + 0.114 * colorPrincipal[2] < 150;
  var colorTitulos = oscuro1 ? colorPrincipal : [30, 30, 30],
    margen = 14,
    anchoUtil = 182,
    y = 0;
  function nueva() {
    doc.addPage();
    y = 16;
  }
  function hueco(alto) {
    if (y + alto > 282) {
      nueva();
    }
  }
  function escribir(texto, tamano, estilo, color, sangria) {
    doc.setFont("helvetica", estilo || "normal");
    doc.setFontSize(tamano);
    doc.setTextColor.apply(doc, color || [25, 25, 30]);
    var lineas = doc.splitTextToSize(pdfLimpio(texto), anchoUtil - (sangria || 0));
    lineas.forEach(function (l) {
      hueco(tamano * 0.45);
      doc.text(l, margen + (sangria || 0), y);
      y += tamano * 0.45;
    });
  }
  function titulo(texto) {
    y += 3;
    hueco(10);
    doc.setFillColor.apply(doc, colorSecundario);
    doc.rect(margen, y - 4, 2, 6, "F");
    escribir(texto.toUpperCase(), 11, "bold", colorTitulos, 4);
    y += 1;
  }
  lista.forEach(function (fichaPartido, i) {
    if (i) doc.addPage();
    y = 0;
    var partido = partidoDe(fichaPartido.partido_id) || {},
      datos = fichaPartido.data || {};
    doc.setFillColor.apply(doc, colorTitulos);
    doc.rect(0, 0, 210, 26, "F");
    doc.setFillColor.apply(doc, colorSecundario);
    doc.rect(0, 26, 210, 2, "F");
    y = 10;
    escribir(
      (
        (partido.jornada ? "Jornada " + partido.jornada + " · " : "") +
        (datos.idaVuelta ? datos.idaVuelta + " · " : "") +
        (S.clubName || "")
      ).trim(),
      9,
      "bold",
      colorSecundario,
    );
    y = 19;
    escribir(
      vsTxt(partido) + (resTxt(partido) ? "   " + resTxt(partido) : ""),
      16,
      "bold",
      [255, 255, 255],
    );
    y = 36;
    escribir(
      [
        fdate(partido.fecha, "short"),
        partido.hora,
        partido.campo,
        partido.tipo || "Liga",
        partido.local ? "Local" : "Visitante",
        "Ficha de " + (fichaPartido.autor_nombre || ""),
      ]
        .filter(Boolean)
        .join(" · "),
      9,
      "normal",
      [90, 90, 100],
    );
    titulo("Sistemas de juego");
    escribir(
      "Inicial " +
        (S.clubName || "nuestro") +
        ": " +
        (datos.sisPropio || "-") +
        "    Inicial rival: " +
        (datos.sisRival || "-"),
      10,
    );
    (datos.cambios || []).forEach(function (cambio) {
      escribir(
        "- " +
          (cambio.eq === "rival" ? "Rival" : "Propio") +
          ", min. " +
          (cambio.min || "?") +
          (cambio.marcador ? " (" + cambio.marcador + ")" : "") +
          ": " +
          (cambio.de || "?") +
          " -> " +
          (cambio.a || "?") +
          (cambio.motivo ? ". " + cambio.motivo : ""),
        10,
        "normal",
        null,
        3,
      );
    });
    titulo("Goles");
    if (!(datos.goles || []).length) escribir("Sin goles anotados.", 10);
    (datos.goles || []).forEach(function (gol) {
      escribir(
        "- " +
          (gol.min ? gol.min + "' " : "") +
          (gol.lado === "contra" ? "En contra" : "A favor") +
          " · " +
          (faseNom(gol.origen) || "Sin origen") +
          (gol.desc ? ": " + gol.desc : ""),
        10,
        "normal",
        null,
        3,
      );
    });
    titulo("Valoración de nuestro equipo");
    FASES.forEach(function (fase) {
      var notasFase = (datos.fases || {})[fase[0]] || {};
      escribir(
        fase[1] + ": " + (notasFase.n || "-") + "/5" + (notasFase.t ? ". " + notasFase.t : ""),
        10,
      );
      y += 0.6;
    });
    titulo("Valoración del rival");
    escribir(datos.rivalTxt || "-", 10);
    titulo("Jugadores del rival");
    [
      ["mas", "Más daño"],
      ["menos", "Menos daño"],
    ].forEach(function (l) {
      (datos[l[0]] || []).forEach(function (jugador) {
        escribir(
          "- " +
            l[1] +
            ": " +
            (jugador.dorsal ? "n.º " + jugador.dorsal : "") +
            (jugador.pos ? ", " + jugador.pos : "") +
            (jugador.txt ? ". " + jugador.txt : ""),
          10,
          "normal",
          null,
          3,
        );
      });
    });
    if (!(datos.mas || []).length && !(datos.menos || []).length)
      escribir("Sin jugadores anotados.", 10);
    if (S.apuntes[fichaPartido.partido_id]) {
      titulo("Mis apuntes privados");
      escribir(S.apuntes[fichaPartido.partido_id], 10);
    }
  });
  return doc.output("arraybuffer");
}
async function descargaPdf(lista, nombre) {
  var contenido = await fichasPdf(lista);
  window.__lastPdf = contenido.slice(0);
  if (S.dl)
    await S.dl.save({ filename: nombre, data: new Blob([contenido], { type: "application/pdf" }) });
}
document.addEventListener("click", async function (e) {
  var b = e.target.closest("[data-bj]");
  if (!b || !SB) return;
  var a = b.dataset.bj;
  if (a === "abrir") {
    go({ name: "darBaja", u: b.dataset.u, modo: "30dias" });
    return;
  }
  if (a === "modo") {
    S.view.modo = b.dataset.v;
    S.view.seguro = false;
    stay();
    return;
  }
  b.disabled = true;
  try {
    if (a === "confirmar") {
      var modo = S.view.modo || "30dias";
      if (modo === "definitiva" && !S.view.seguro) {
        S.view.seguro = true;
        stay();
        return;
      }
      var nom = who(S.view.u),
        u = S.view.u;
      var r = await SB.rpc("dar_baja_entrenador", { c: CUENTA.club_id, u: u, modo: modo });
      if (r.error) throw r.error;
      delete S.asig[u];
      var aviso = "";
      if (modo === "30dias") {
        var r2 = await SB.functions.invoke("aviso-baja", {
          body: { club_id: CUENTA.club_id, user_id: u },
        });
        if (r2.error) aviso = " No se ha podido enviar el correo: avísale tú.";
      }
      await cargaBajas();
      toast(
        (modo === "definitiva"
          ? nom + " ya no tiene acceso. Sus fichas se quedan en el club."
          : nom + " tiene 30 días para descargar sus fichas.") + aviso,
      );
      go({ name: "home" });
    } else if (a === "pdf" || a === "pdfTodo") {
      var l = a === "pdf" ? [S.fichas[b.dataset.id]] : misFichas();
      var sueltos = Object.keys(S.apuntes).filter(function (k) {
        return S.apuntes[k] && !S.fichas[k];
      });
      if (a === "pdfTodo")
        sueltos.forEach(function (k) {
          l.push({ partido_id: k, data: {}, autor_nombre: CUENTA.nombre || "" });
        });
      await descargaPdf(
        l.filter(Boolean),
        a === "pdf"
          ? "Ficha_" + b.dataset.id + ".pdf"
          : "Mis_fichas_" +
              (S.clubName || "club")
                .normalize("NFD")
                .replace(/[̀-ͯ]/g, "")
                .replace(/[^A-Za-z0-9]+/g, "_") +
              ".pdf",
      );
      toast("PDF descargado");
    }
  } catch (err) {
    toast(
      err && err.message === "jspdf"
        ? "No se ha podido cargar el generador de PDF. Revisa la conexión."
        : "No se ha podido completar: " + ((err && err.message) || ""),
    );
  }
  b.disabled = false;
});
