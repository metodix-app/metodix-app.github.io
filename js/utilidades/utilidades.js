'use strict';

/* ================= UTILIDADES ================= */
function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
function pad(n){ return String(n).padStart(2,'0'); }
function ymd(d){ return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate()); }
function pdate(s){ var p = s.split('-'); return new Date(+p[0], +p[1]-1, +p[2]); }
function today(){ return ymd(new Date()); }
function addDays(s, n){ var d = pdate(s); d.setDate(d.getDate()+n); return ymd(d); }
function monday(s){ var d = pdate(s), k = (d.getDay()+6)%7; d.setDate(d.getDate()-k); return ymd(d); }
function fdate(s, mode){
  var d = pdate(s);
  if(mode === 'day') return String(d.getDate());
  if(mode === 'mon') return d.toLocaleDateString('es-ES',{month:'short'}).replace('.','');
  if(mode === 'short') return d.toLocaleDateString('es-ES',{day:'numeric', month:'short'});
  return d.toLocaleDateString('es-ES',{weekday:'long', day:'numeric', month:'long'});
}
function uid(){ return Date.now().toString(36) + Math.random().toString(36).slice(2,6); }
function hash(s){ var h = 0; for(var i = 0; i < s.length; i++) h = (h*31 + s.charCodeAt(i)) >>> 0; return h; }
var toastT;
function toast(m){ var el = document.getElementById('toast'); el.textContent = m; clearTimeout(toastT); toastT = setTimeout(function(){ el.textContent = ''; }, 2800); }
function team(id){ return TEAMS.find(function(t){ return t.id === id; }); }
function teamAlt(t){ var c = S.config && S.config[t.id]; return c && c.alt !== undefined ? c.alt : (t.alt || null); }
function altOk(t, f){ var al = teamAlt(t); if(!al) return true; var w = Math.round((pdate(monday(f)) - pdate(monday(al.ref))) / 604800000); return ((w % 2) + 2) % 2 === al.par; }
function daysOn(t, f){ var al = teamAlt(t); return teamDays(t).filter(function(d){ return !al || d !== al.d || altOk(t, f); }); }
function teamDays(t){ var c = S.config && S.config[t.id]; return c && Array.isArray(c.dias) ? c.dias : t.dias; }
function mesoFor(f){
  var m = MESOS.find(function(x){ return f >= x.ini && f <= x.fin; });
  if(m) return {m:m, paron:false};
  var prev = MESOS.filter(function(x){ return x.fin < f; }).pop();
  return {m: prev || MESOS[0], paron:true};
}

