"use strict";

/* ================= DATOS DEL CLUB ================= */
var ETAPAS = { ini: "Iniciación", des: "Desarrollo", per: "Perfeccionamiento", ren: "Rendimiento" };
var TEAMS =
  []; /* equipos del club: se cargan de la base de datos (config/club o la configuración general) */
var PR = {
  pm: "Pase y movimiento",
  pf: "Perfil y orientación",
  pa: "Pared y apoyos",
  sb: "Salida de balón y progresión",
  ap: "Amplitud y profundidad",
  rp: "Reacción tras pérdida",
  jc: "Juego completo",
  co: "Consolidación",
};
var MESOS = [];
var REGLA = {
  pm: "si el que pasa se queda quieto, saque para el rival",
  pf: "el gol solo vale si el último pase se recibe perfilado y se juega hacia delante",
  pa: "gol doble si llega tras una pared o una combinación",
  sb: "todo saque del portero en corto; gol doble si la jugada empieza en el portero",
  ap: "gol doble tras un cambio de orientación",
  rp: "el equipo que pierde tiene 5 segundos para recuperar; si lo consigue, punto extra",
  jc: "la regla del principio que más haya fallado en la evaluación",
  co: "partido libre con las consignas de la temporada",
};
var SLOTS = {
  act: "Calentamiento",
  p1: "Primera parte · elementos del mesociclo",
  p2: "Segunda parte · puesta en práctica con finalización",
  abp: "Balón parado (ABP)",
  par: "Tercera parte · partido condicionado",
  fis: "Preparación física (opcional)",
  cal: "Vuelta a la calma",
  por: "Específico de porteros",
};
var SLOTS_OLD = { rue: "Rueda de pase o rondo", pri: "Parte principal" };
var TIPOS = { post: "Compensatoria", media: "Media semana", pre: "Pre-partido" };
var TIPO_TXT = {
  post: "Sesión compensatoria, la primera después del partido: calentamiento suave, los elementos del mesociclo y finalización, sin partido condicionado. En la vuelta a la calma se repasa el partido.",
  media:
    "Sesión principal de la semana: el principio del mesociclo con más carga e intensidad, finalización y partido condicionado.",
  pre: "Antes del partido: menos volumen, el principio secundario, finalización, balón parado (rutinas a favor y en contra) y partido condicionado aplicado al próximo rival.",
};
/* [parte, minutos, principio: m del mesociclo / s secundario] */
var ESTR = {
  post90: [
    ["act", 15],
    ["p1", 15, "m"],
    ["p1", 15, "s"],
    ["p2", 20, "m"],
    ["p2", 20, "s"],
    ["cal", 5],
  ],
  media90: [
    ["act", 15],
    ["p1", 15, "m"],
    ["p1", 15, "m"],
    ["p2", 20, "m"],
    ["par", 20],
    ["cal", 5],
  ],
  pre90: [
    ["act", 15],
    ["p1", 15, "s"],
    ["p1", 10, "s"],
    ["p2", 20, "s"],
    ["abp", 10],
    ["par", 15],
    ["cal", 5],
  ],
  post60: [
    ["act", 10],
    ["p1", 10, "m"],
    ["p1", 10, "s"],
    ["p2", 12, "m"],
    ["p2", 13, "s"],
    ["cal", 5],
  ],
  media60: [
    ["act", 10],
    ["p1", 10, "m"],
    ["p1", 10, "m"],
    ["p2", 12, "m"],
    ["par", 13],
    ["cal", 5],
  ],
  pre60: [
    ["act", 8],
    ["p1", 8, "s"],
    ["p1", 7, "s"],
    ["p2", 10, "s"],
    ["abp", 8],
    ["par", 14],
    ["cal", 5],
  ],
};
var OBJP = {
  pm: "Ofrecer líneas de pase y moverse después de pasar.",
  pf: "Perfilarse antes de recibir para jugar hacia delante.",
  pa: "Combinar con apoyos cercanos para superar al rival.",
  sb: "Iniciar el juego desde el portero y progresar con pase.",
  ap: "Ocupar el campo con amplitud y profundidad.",
  rp: "Presionar tras la pérdida para recuperar cerca del balón.",
};
var DOW = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
