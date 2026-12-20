'use strict';

/* ================= BANCO DE EJERCICIOS (con diagrama) =================
   d: w,h en metros; z zonas [x,y,w,h,etiqueta]; g porterías [x,y,largo,'h'|'v',mini];
   k conos [[x,y]]; ld escalera [x,y,w,h]; ar aros [[x,y]]; m línea de medio campo ('v'|'h');
   p jugadores [tipo,x,y,etiqueta,bal] tipo a=equipo, b=rival, c=comodín, p=portero, e=entrenador;
   f flechas [tipo,x1,y1,x2,y2] tipo p=pase, m=movimiento, c=conducción */
var BANK = []; /* banco de ejercicios: se carga de la tabla «ejercicios» de Supabase (común + el del club) */
var DRIVE = [];
BANK = BANK.concat(DRIVE);
var MF = [];
BANK = BANK.concat(MF);
var SALA = [];
BANK = BANK.concat(SALA);
var F11 = [];
BANK = BANK.concat(F11);
var MODS = {sala:'Fútbol sala', campo:'Fútbol campo', ambos:'Sala y campo'};
var CAMPO_RE = /centro|banda|carril|c[óo]rner|falta lateral|falta frontal|11x11|f[úu]tbol 7|pasillo|amplitud|profundidad|cambio.? de orientaci|desdobl|doblamiento|juego de posici[óo]n|vigilancias|8 sectores|2 estilos|zona de creaci|medio campo|campo completo/i;
function modOf(b){
  if(b.mod) return b.mod;
  if(b.s === 'cal') return 'ambos';
  var t = b.n + ' ' + (b.g || '');
  if(b.src && /partidos t[áa]cticos/i.test(b.src)) return 'campo';
  if(b.src && /posesi[óo]n/i.test(b.src) && !/rondo/i.test(b.n)) return 'campo';
  if(b.d && Math.max(b.d.w, b.d.h) > 45) return 'campo';
  if(CAMPO_RE.test(t)) return 'campo';
  return 'ambos';
}
BANK.forEach(function(b){ b.mod = modOf(b); });
var MODQ = null;
function modOk(b){ return !MODQ || b.mod === 'ambos' || b.mod === MODQ; }
var BYID = {}; BANK.forEach(function(b){ BYID[b.id] = b; });
/* Ficha al estilo Camelot: se calcula a partir del ejercicio (jugadores, rivales, espacio) */
function ficha(b){
  if(b.fic) return b.fic;
  var pl = b.d.p || [], n = pl.filter(function(p){ return p[0] !== 'e'; }).length, riv = pl.some(function(p){ return p[0] === 'b'; }), ppl = n ? (b.d.w*b.d.h)/n : 999;
  var es = b.s === 'act' || b.s === 'cal' ? 'Circuito' : /Rondo/.test(b.n) ? 'Rondo' : /Rueda|Pases por/.test(b.n) ? 'Rueda de Pases' : /Posesión|Juego de posición/.test(b.n) ? 'Juego de Posición' : /Partido/.test(b.n) ? 'Partidos' : 'Situaciones Reducidas';
  var di = b.s === 'cal' ? 'Recuperación' : (b.s === 'act' || !riv) ? 'ADM' : ppl < 90 ? 'Intensiva (interacción)' : 'Extensiva';
  var si = b.s === 'cal' ? 'Estructura Completa' : n <= 6 ? 'Sectorial' : n <= 14 ? 'Intersectorial' : 'Estructura Completa';
  var co = b.s === 'act' || b.s === 'cal' ? 'Coordinación Jugador/a' : n <= 2 ? 'Coordinación Jugador/a' : n <= 8 ? 'Coordinación Jugadores/as' : 'Coordinación Equipo';
  var cx = !riv ? 'Baja' : n <= 10 ? 'Media' : 'Alta';
  var en = es === 'Rueda de Pases' || es === 'Circuito' ? 'Mando directo' : es === 'Partidos' || es === 'Juego de Posición' ? 'Resolución de problemas' : 'Descubrimiento guiado';
  return {cx:cx, es:es, di:di, si:si, co:co, en:en, n:n};
}
function carga(dur, di){
  dur = +dur || 0;
  if(di === 'ADM' || di === 'Recuperación') return 'Continuo, ' + dur + ' min';
  if(di === 'Intensiva (interacción)'){ var s1 = dur > 15 ? 4 : 3, n1 = Math.max(1, Math.floor((dur + 1) / (s1 + 1))); return n1 + ' × ' + s1 + '′ (pausa 1′)'; }
  var n2 = dur >= 20 ? 3 : 2, s2 = Math.max(3, Math.floor((dur - (n2 - 1) * 1.5) / n2)); return n2 + ' × ' + s2 + '′ (pausa 1′30″)';
}

