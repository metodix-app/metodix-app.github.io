"use strict";

/* ================= UTILIDADES ================= */
function esc(texto) {
  return String(texto == null ? "" : texto).replace(/[&<>"']/g, function (caracter) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[caracter];
  });
}
function pad(numero) {
  return String(numero).padStart(2, "0");
}
function ymd(fecha) {
  return fecha.getFullYear() + "-" + pad(fecha.getMonth() + 1) + "-" + pad(fecha.getDate());
}
function pdate(texto) {
  var partes = texto.split("-");
  return new Date(+partes[0], +partes[1] - 1, +partes[2]);
}
function today() {
  return ymd(new Date());
}
function addDays(texto, dias) {
  var fecha = pdate(texto);
  fecha.setDate(fecha.getDate() + dias);
  return ymd(fecha);
}
function monday(texto) {
  var fecha = pdate(texto),
    desfase = (fecha.getDay() + 6) % 7;
  fecha.setDate(fecha.getDate() - desfase);
  return ymd(fecha);
}
function fdate(texto, mode) {
  var fecha = pdate(texto);
  if (mode === "day") return String(fecha.getDate());
  if (mode === "mon") return fecha.toLocaleDateString("es-ES", { month: "short" }).replace(".", "");
  if (mode === "short")
    return fecha.toLocaleDateString("es-ES", { day: "numeric", month: "short" });
  return fecha.toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" });
}
function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}
function hash(texto) {
  var resultado = 0;
  for (var i = 0; i < texto.length; i++) resultado = (resultado * 31 + texto.charCodeAt(i)) >>> 0;
  return resultado;
}
var toastT;
function toast(mensaje) {
  var elemento = document.getElementById("toast");
  elemento.textContent = mensaje;
  clearTimeout(toastT);
  toastT = setTimeout(function () {
    elemento.textContent = "";
  }, 2800);
}
function team(id) {
  return TEAMS.find(function (equipo) {
    return equipo.id === id;
  });
}
function teamAlt(equipo) {
  var config = S.config && S.config[equipo.id];
  return config && config.alt !== undefined ? config.alt : equipo.alt || null;
}
function altOk(equipo, fecha) {
  var alterna = teamAlt(equipo);
  if (!alterna) return true;
  var semanas = Math.round((pdate(monday(fecha)) - pdate(monday(alterna.ref))) / 604800000);
  return ((semanas % 2) + 2) % 2 === alterna.par;
}
function daysOn(equipo, fecha) {
  var alterna = teamAlt(equipo);
  return teamDays(equipo).filter(function (dia) {
    return !alterna || dia !== alterna.d || altOk(equipo, fecha);
  });
}
function teamDays(equipo) {
  var config = S.config && S.config[equipo.id];
  return config && Array.isArray(config.dias) ? config.dias : equipo.dias;
}
function mesoFor(fecha) {
  var meso = MESOS.find(function (cadaMeso) {
    return fecha >= cadaMeso.ini && fecha <= cadaMeso.fin;
  });
  if (meso) return { m: meso, paron: false };
  var prev = MESOS.filter(function (cadaMeso) {
    return cadaMeso.fin < fecha;
  }).pop();
  return { m: prev || MESOS[0], paron: true };
}
