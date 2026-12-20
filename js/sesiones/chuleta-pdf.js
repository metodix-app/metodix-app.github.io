"use strict";

/* ================= CHULETA EN PDF ================= */
var jsPdfP = null;
function loadJsPdf() {
  if (window.jspdf) return Promise.resolve(window.jspdf);
  if (!jsPdfP)
    jsPdfP = new Promise(function (resolver, rechazar) {
      var script = document.createElement("script");
      script.src = "https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js";
      script.onload = function () {
        window.jspdf ? resolver(window.jspdf) : rechazar(new Error("jspdf"));
      };
      script.onerror = function () {
        jsPdfP = null;
        rechazar(new Error("jspdf"));
      };
      document.head.appendChild(script);
    });
  return jsPdfP;
}
function toJpeg(origen, isSvg) {
  return new Promise(function (resolver) {
    var url = origen,
      made = false;
    if (isSvg) {
      url = URL.createObjectURL(new Blob([origen], { type: "image/svg+xml" }));
      made = true;
    }
    var imagen = new Image();
    if (!isSvg && /^https?:/.test(url)) imagen.crossOrigin = "anonymous";
    imagen.onload = function () {
      try {
        var ancho = imagen.naturalWidth || 900,
          alto = imagen.naturalHeight || 600;
        if (isSvg) {
          var escala = 1100 / ancho;
          ancho = 1100;
          alto = Math.round(alto * escala);
        }
        var lienzo = document.createElement("canvas");
        lienzo.width = ancho;
        lienzo.height = alto;
        var contexto = lienzo.getContext("2d");
        contexto.fillStyle = "#fff";
        contexto.fillRect(0, 0, ancho, alto);
        contexto.drawImage(imagen, 0, 0, ancho, alto);
        resolver({ data: lienzo.toDataURL("image/jpeg", 0.82), w: ancho, h: alto });
      } catch (e) {
        resolver(null);
      }
      if (made) URL.revokeObjectURL(url);
    };
    imagen.onerror = function () {
      if (made) URL.revokeObjectURL(url);
      resolver(null);
    };
    imagen.src = url;
  });
}
function diagImg(ejercicio) {
  if (!ejercicio) return Promise.resolve(null);
  if (!ejercicio.d) return ejercicio.img ? toJpeg(ejercicio.img, false) : Promise.resolve(null);
  var coincidencia = diag(ejercicio.d, true).match(/<svg[\s\S]*<\/svg>/);
  if (!coincidencia) return Promise.resolve(null);
  var svg = coincidencia[0].replace(
    "<svg ",
    '<svg xmlns="http://www.w3.org/2000/svg" width="1100" height="' +
      Math.round(
        (1100 * (ejercicio.d.h + 2 * (Math.max(ejercicio.d.w, ejercicio.d.h) * 0.05 + 1))) /
          (ejercicio.d.w + 2 * (Math.max(ejercicio.d.w, ejercicio.d.h) * 0.05 + 1)),
      ) +
      '" ',
  );
  return toJpeg(svg, true);
}
function pdfTxt(texto) {
  return String(texto == null ? "" : texto)
    .replace(/[′’‘]/g, "'")
    .replace(/[″“”]/g, '"')
    .replace(/[–—]/g, "-")
    .replace(/→/g, "->")
    .replace(/…/g, "...")
    .replace(/[^\x00-\xFF]/g, "");
}
async function chuletaPdf(sesion) {
  var JsPDF = (await loadJsPdf()).jsPDF;
  var imgs = await Promise.all(
    sesion.tareas.map(function (tarea) {
      return tarea.slot === "cal" ? null : diagImg(BYID[tarea.bid]);
    }),
  );
  var escalas = [1, 0.93, 0.86, 0.8, 0.75, 0.7, 0.66, 0.62],
    doc = null;
  for (var indiceEscala = 0; indiceEscala < escalas.length; indiceEscala++) {
    doc = chuletaDoc(JsPDF, sesion, imgs, escalas[indiceEscala]);
    if (doc.getNumberOfPages() <= 2 && doc.__obsOk) break;
  }
  return doc.output("arraybuffer");
}
/* Colores del club para los PDF: 0 = el oscuro (azul en el Cimadevilla), 1 = el de acento (dorado) */
function pdfColor(esAcento) {
  var color =
    getComputedStyle(document.documentElement)
      .getPropertyValue(esAcento ? "--gold" : "--navy")
      .trim() || (esAcento ? "#C9A227" : "#0E1B3D");
  var numero = parseInt(color.replace("#", ""), 16);
  return isNaN(numero)
    ? esAcento
      ? [201, 162, 39]
      : [14, 27, 61]
    : [(numero >> 16) & 255, (numero >> 8) & 255, numero & 255];
}
function chuletaDoc(JsPDF, sesion, imgs, escala) {
  var doc = new JsPDF({ unit: "mm", format: "a4" });
  var equipo = team(sesion.equipo),
    margen = 12,
    anchoPagina = 210,
    y = 0,
    NAVY = pdfColor(0),
    GOLD = pdfColor(1),
    colorSuave = [74, 86, 118];
  function font(tamano, estilo, col) {
    doc.setFont("helvetica", estilo || "normal");
    doc.setFontSize(tamano * (tamano >= 12 ? 1 : escala));
    doc.setTextColor.apply(doc, col || [20, 24, 40]);
  }
  function altoLinea(tamano) {
    return tamano * escala * 0.42;
  }
  function newPage() {
    doc.addPage();
    y = 14;
  }
  function ensure(alto) {
    if (y + alto > 284) {
      newPage();
      return true;
    }
    return false;
  }
  function write(texto, x, ancho, tamano, estilo, col) {
    font(tamano, estilo, col);
    var lineas = doc.splitTextToSize(pdfTxt(texto), ancho);
    lineas.forEach(function (linea) {
      ensure(altoLinea(tamano));
      doc.text(linea, x, y + altoLinea(tamano) * 0.8);
      y += altoLinea(tamano);
    });
    return lineas.length;
  }
  function label(texto, x, ancho) {
    write(texto.toUpperCase(), x, ancho, 7.5, "bold", colorSuave);
    y += 0.3;
  }
  // cabecera
  doc.setFillColor.apply(doc, NAVY);
  doc.rect(0, 0, anchoPagina, 27, "F");
  doc.setFillColor.apply(doc, GOLD);
  doc.rect(0, 27, anchoPagina, 1.4, "F");
  font(16, "bold", [255, 255, 255]);
  doc.text(pdfTxt(equipo.n + " · " + fdate(sesion.fecha)), margen, 11);
  font(9.5, "normal", [225, 228, 236]);
  doc.text(
    pdfTxt(
      [
        equipo.hora ? equipo.hora.replace("-", " a ") : "",
        equipo.lugar,
        TIPOS[sesion.tipo || "media"],
        sesion.tareas.reduce(function (acumulado, x) {
          return acumulado + (+x.dur || 0);
        }, 0) + " minutos",
      ]
        .filter(Boolean)
        .join("  ·  "),
    ),
    margen,
    17.5,
  );
  doc.text(
    pdfTxt(
      "Mesociclo " +
        sesion.meso +
        " · " +
        PR[sesion.pr] +
        (sesion.prTarea && sesion.prTarea !== sesion.pr
          ? " (tarea principal: " + PR[sesion.prTarea] + ")"
          : ""),
    ),
    margen,
    22.5,
  );
  font(8, "bold", GOLD);
  doc.text(pdfTxt((S.clubName || "").toUpperCase()), anchoPagina - margen, 11, { align: "right" });
  y = 33;
  // objetivos y asistencia
  var col = (anchoPagina - 2 * margen - 6) / 2,
    y0 = y,
    yA,
    yB;
  label("Objetivos de la sesión", margen, col);
  (sesion.objs || []).forEach(function (objetivo, i) {
    write(i + 1 + ". " + objetivo, margen, col, 9);
  });
  yA = y;
  y = y0;
  label("Asistencia", margen + col + 6, col);
  var pres = asistentes(sesion),
    ausentes = plantilla(sesion.equipo).filter(function (jugador) {
      return (sesion.asis || {})[jugador.id];
    }),
    numPorteros = pres.filter(function (jugador) {
      return jugador.pt;
    }).length;
  write(
    pres.length -
      numPorteros +
      " de campo y " +
      numPorteros +
      " portero" +
      (numPorteros === 1 ? "" : "s") +
      ".",
    margen + col + 6,
    col,
    9,
    "bold",
  );
  write(
    ausentes.length
      ? "Ausentes: " +
          ausentes
            .map(function (jugador) {
              return nombreCorto(jugador);
            })
            .join(", ") +
          "."
      : "Sin ausencias.",
    margen + col + 6,
    col,
    9,
  );
  if ((sesion.extra || []).length)
    write(
      "De otro equipo: " + sesion.extra.map(nombreCorto).join(", ") + ".",
      margen + col + 6,
      col,
      9,
    );
  yB = y;
  y = Math.max(yA, yB) + 3;
  // tareas
  sesion.tareas.forEach(function (x, i) {
    var imagen = imgs[i],
      anchoDiagrama = 64 * escala,
      altoDiagrama = imagen ? (anchoDiagrama * imagen.h) / imagen.w : 0;
    if (ensure(Math.min(60, Math.max(altoDiagrama, 24) + 10))) {
    }
    var altoBarra = 7.5 * escala;
    doc.setFillColor(243, 244, 247);
    doc.rect(margen, y, anchoPagina - 2 * margen, altoBarra, "F");
    doc.setFillColor.apply(doc, GOLD);
    doc.rect(margen, y, 1.4, altoBarra, "F");
    font(10.5, "bold", NAVY);
    doc.text(pdfTxt(i + 1 + ". " + x.nombre), margen + 4, y + altoBarra * 0.69, {
      maxWidth: anchoPagina - 2 * margen - 50,
    });
    font(8, "bold", colorSuave);
    doc.text(
      pdfTxt(slotName(x.slot).split(" · ")[0] + " · " + x.dur + " min"),
      anchoPagina - margen - 2,
      y + altoBarra * 0.68,
      { align: "right" },
    );
    y += altoBarra + 2.5 * escala;
    var arriba = y,
      paginaInicial = doc.getNumberOfPages(),
      xTexto = imagen ? margen + anchoDiagrama + 5 : margen,
      anchoTexto = anchoPagina - margen - xTexto;
    if (imagen) {
      doc.addImage(imagen.data, "JPEG", margen, y, anchoDiagrama, altoDiagrama);
    }
    var ejercicioBanco = BYID[x.bid],
      blocks = [
        ["Objetivo", x.obj],
        ["Tiempo", x.carga],
        ["Espacio", x.esp || (ejercicioBanco && ejercicioBanco.esp) || ""],
        ["Desarrollo", x.org],
      ]
        .concat(
          repasoF11(sesion, x)
            ? [
                [
                  "Repaso del partido",
                  "Mientras hacen los ejercicios, el entrenador repasa dos o tres situaciones del partido con preguntas al grupo; al terminar, cada jugador dice su esfuerzo de 0 a 10.",
                ],
              ]
            : [],
        )
        .concat([["Consignas", x.cons]]);
    blocks.forEach(function (bloque) {
      if (!bloque[1]) return;
      label(bloque[0], xTexto, anchoTexto);
      write(bloque[1], xTexto, anchoTexto, 8.6);
      y += escala;
    });
    var pasos = progresion(x, sesion);
    if (pasos) {
      label("Progresión por series", xTexto, anchoTexto);
      pasos.forEach(function (p) {
        write(p.lab + ": " + p.txt, xTexto, anchoTexto, 8.6);
      });
      y += 1;
    }
    var plan = planTarea(sesion, x);
    if (plan && plantilla(sesion.equipo).length) {
      if (imagen && doc.getNumberOfPages() === paginaInicial && y < arriba + altoDiagrama + 2)
        y = arriba + altoDiagrama + 2;
      var gcols = Math.min(4, plan.grupos.length) || 1,
        anchoGrupo = (anchoPagina - 2 * margen - (gcols - 1) * 3) / gcols;
      font(8);
      var est = 0;
      for (var filaInicial = 0; filaInicial < plan.grupos.length; filaInicial += gcols) {
        var maximo = 0;
        plan.grupos.slice(filaInicial, filaInicial + gcols).forEach(function (grupo) {
          maximo = Math.max(
            maximo,
            1 +
              doc.splitTextToSize(pdfTxt(grupo[1].map(nombreCorto).join(", ")), anchoGrupo).length,
          );
        });
        est += maximo * altoLinea(8) + 1.5;
      }
      font(8, "italic");
      plan.notas.forEach(function (n) {
        est += doc.splitTextToSize(pdfTxt(n), anchoPagina - 2 * margen).length * altoLinea(8);
      });
      ensure(est + 6);
      label("Hoy: " + plan.hoy, margen, anchoPagina - 2 * margen);
      plan.notas.forEach(function (n) {
        write(n, margen, anchoPagina - 2 * margen, 8, "italic", colorSuave);
      });
      var yGrupo = y,
        maxY = y;
      plan.grupos.forEach(function (grupo, indiceGrupo) {
        var columna = indiceGrupo % gcols;
        if (columna === 0 && indiceGrupo > 0) {
          y = maxY + 1.5;
          yGrupo = y;
        }
        y = yGrupo;
        var xGrupo = margen + columna * (anchoGrupo + 3);
        write(grupo[0] + " (" + grupo[1].length + ")", xGrupo, anchoGrupo, 8, "bold", NAVY);
        write(grupo[1].map(nombreCorto).join(", "), xGrupo, anchoGrupo, 8);
        maxY = Math.max(maxY, y);
      });
      y = maxY;
    }
    if (imagen && doc.getNumberOfPages() === paginaInicial && y < arriba + altoDiagrama)
      y = arriba + altoDiagrama;
    y += 4 * escala;
  });
  // observaciones
  var altoMinimo = 22;
  doc.__obsOk = true;
  if (y + 6 + altoMinimo > 284) {
    if (doc.getNumberOfPages() < 2) newPage();
    else doc.__obsOk = false;
  }
  if (doc.__obsOk) {
    label(
      "Observaciones del entrenador (se puede escribir en el PDF)",
      margen,
      anchoPagina - 2 * margen,
    );
    var alto = Math.max(altoMinimo, Math.min(70, 284 - y - 2));
    doc.setDrawColor(194, 199, 208);
    doc.setFillColor(250, 250, 252);
    doc.rect(margen, y + 1, anchoPagina - 2 * margen, alto, "FD");
    var campoTexto = new window.jspdf.AcroFormTextField();
    campoTexto.fieldName = "observaciones";
    campoTexto.multiline = true;
    campoTexto.fontSize = 9;
    campoTexto.Rect = [margen + 1, y + 2, anchoPagina - 2 * margen - 2, alto - 2];
    campoTexto.value = pdfTxt(sesion.obs || "");
    doc.addField(campoTexto);
    y += alto + 2;
  }
  var n = doc.getNumberOfPages();
  for (var p = 1; p <= n; p++) {
    doc.setPage(p);
    font(7.5, "normal", colorSuave);
    doc.text(
      pdfTxt(
        (S.clubName || "Metodix") +
          " · Sesiones · " +
          equipo.n +
          " · " +
          fdate(sesion.fecha, "short"),
      ),
      margen,
      292,
    );
    doc.text(p + " / " + n, anchoPagina - margen, 292, { align: "right" });
  }
  return doc;
}
