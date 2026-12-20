"use strict";

/* ================= BANCO DE EJERCICIOS (con diagrama) =================
   d: w,h en metros; z zonas [x,y,w,h,etiqueta]; g porterías [x,y,largo,'h'|'v',mini];
   k conos [[x,y]]; ld escalera [x,y,w,h]; ar aros [[x,y]]; m línea de medio campo ('v'|'h');
   p jugadores [tipo,x,y,etiqueta,bal] tipo a=equipo, b=rival, c=comodín, p=portero, e=entrenador;
   f flechas [tipo,x1,y1,x2,y2] tipo p=pase, m=movimiento, c=conducción */
var BANK =
  []; /* banco de ejercicios: se carga de la tabla «ejercicios» de Supabase (común + el del club) */
var DRIVE = [];
BANK = BANK.concat(DRIVE);
var MF = [];
BANK = BANK.concat(MF);
var SALA = [];
BANK = BANK.concat(SALA);
var F11 = [];
BANK = BANK.concat(F11);
var MODS = { sala: "Fútbol sala", campo: "Fútbol campo", ambos: "Sala y campo" };
var CAMPO_RE =
  /centro|banda|carril|c[óo]rner|falta lateral|falta frontal|11x11|f[úu]tbol 7|pasillo|amplitud|profundidad|cambio.? de orientaci|desdobl|doblamiento|juego de posici[óo]n|vigilancias|8 sectores|2 estilos|zona de creaci|medio campo|campo completo/i;
function modOf(ejercicio) {
  if (ejercicio.mod) return ejercicio.mod;
  if (ejercicio.s === "cal") return "ambos";
  var texto = ejercicio.n + " " + (ejercicio.g || "");
  if (ejercicio.src && /partidos t[áa]cticos/i.test(ejercicio.src)) return "campo";
  if (ejercicio.src && /posesi[óo]n/i.test(ejercicio.src) && !/rondo/i.test(ejercicio.n))
    return "campo";
  if (ejercicio.d && Math.max(ejercicio.d.w, ejercicio.d.h) > 45) return "campo";
  if (CAMPO_RE.test(texto)) return "campo";
  return "ambos";
}
BANK.forEach(function (b) {
  b.mod = modOf(b);
});
var MODQ = null;
function modOk(ejercicio) {
  return !MODQ || ejercicio.mod === "ambos" || ejercicio.mod === MODQ;
}
var BYID = {};
BANK.forEach(function (b) {
  BYID[b.id] = b;
});
/* Ficha al estilo Camelot: se calcula a partir del ejercicio (jugadores, rivales, espacio) */
function ficha(ejercicio) {
  if (ejercicio.fic) return ejercicio.fic;
  var piezas = ejercicio.d.p || [],
    numJugadores = piezas.filter(function (pieza) {
      return pieza[0] !== "e";
    }).length,
    hayRival = piezas.some(function (pieza) {
      return pieza[0] === "b";
    }),
    espacioPorJugador = numJugadores ? (ejercicio.d.w * ejercicio.d.h) / numJugadores : 999;
  var estructura =
    ejercicio.s === "act" || ejercicio.s === "cal"
      ? "Circuito"
      : /Rondo/.test(ejercicio.n)
        ? "Rondo"
        : /Rueda|Pases por/.test(ejercicio.n)
          ? "Rueda de Pases"
          : /Posesión|Juego de posición/.test(ejercicio.n)
            ? "Juego de Posición"
            : /Partido/.test(ejercicio.n)
              ? "Partidos"
              : "Situaciones Reducidas";
  var dinamica =
    ejercicio.s === "cal"
      ? "Recuperación"
      : ejercicio.s === "act" || !hayRival
        ? "ADM"
        : espacioPorJugador < 90
          ? "Intensiva (interacción)"
          : "Extensiva";
  var situacion =
    ejercicio.s === "cal"
      ? "Estructura Completa"
      : numJugadores <= 6
        ? "Sectorial"
        : numJugadores <= 14
          ? "Intersectorial"
          : "Estructura Completa";
  var coordinacion =
    ejercicio.s === "act" || ejercicio.s === "cal"
      ? "Coordinación Jugador/a"
      : numJugadores <= 2
        ? "Coordinación Jugador/a"
        : numJugadores <= 8
          ? "Coordinación Jugadores/as"
          : "Coordinación Equipo";
  var complejidad = !hayRival ? "Baja" : numJugadores <= 10 ? "Media" : "Alta";
  var estiloEnsenanza =
    estructura === "Rueda de Pases" || estructura === "Circuito"
      ? "Mando directo"
      : estructura === "Partidos" || estructura === "Juego de Posición"
        ? "Resolución de problemas"
        : "Descubrimiento guiado";
  return {
    cx: complejidad,
    es: estructura,
    di: dinamica,
    si: situacion,
    co: coordinacion,
    en: estiloEnsenanza,
    n: numJugadores,
  };
}
function carga(duracion, dinamica) {
  duracion = +duracion || 0;
  if (dinamica === "ADM" || dinamica === "Recuperación") return "Continuo, " + duracion + " min";
  if (dinamica === "Intensiva (interacción)") {
    var minutosIntensivos = duracion > 15 ? 4 : 3,
      seriesIntensivas = Math.max(1, Math.floor((duracion + 1) / (minutosIntensivos + 1)));
    return seriesIntensivas + " × " + minutosIntensivos + "′ (pausa 1′)";
  }
  var seriesExtensivas = duracion >= 20 ? 3 : 2,
    minutosExtensivos = Math.max(
      3,
      Math.floor((duracion - (seriesExtensivas - 1) * 1.5) / seriesExtensivas),
    );
  return seriesExtensivas + " × " + minutosExtensivos + "′ (pausa 1′30″)";
}
