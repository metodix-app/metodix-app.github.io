'use strict';

/* ================= ESTADO Y DATOS ================= */
var LS = 'cima-sesiones-v1';
var S = {ready:false, db:null, dl:null, user:null, sessions:{}, config:{}, plant:{}, pMaster:{}, pCoach:{}, sesBy:{}, src:{}, asig:{}, sol:{}, names:{}, view:{name:'home'}, role:null, week:null, readOnly:false};
var ME = {uid:null, owner:false, teams:[], asigOk:false, solMine:null};
function coachesOf(tid){ return Object.keys(S.asig).filter(function(u){ return (S.asig[u] || []).indexOf(tid) >= 0; }); }
function myTeams(){ return ME.owner ? TEAMS : TEAMS.filter(function(t){ return ME.teams.indexOf(t.id) >= 0; }); }
function sesCol(u){ return 'cuentas/' + u + '/sesiones'; }
function roleOk(r){ if(r === 'admin') return !!(SB && CUENTA && CUENTA.admin); return r === 'coord' ? ME.owner : myTeams().some(function(t){ return t.id === r; }); }
function mergeSessions(){
  var m = {}, src = {};
  Object.keys(S.sesBy).forEach(function(p){ var g = S.sesBy[p] || {}; Object.keys(g).forEach(function(id){ var x = g[id]; if(!m[id] || (x.actualizado || 0) > (m[id].actualizado || 0)){ m[id] = x; src[id] = p; } }); });
  if(!ME.owner){ Object.keys(m).forEach(function(id){ if(ME.teams.indexOf(m[id].equipo) < 0) delete m[id]; }); }
  S.sessions = m; S.src = src;
}
try{ var r0 = localStorage.getItem(LS + '-rol'); if(r0 && (r0 === 'coord' || TEAMS.some(function(t){ return t.id === r0; }))) S.role = r0; }catch(e){}
(function(){ var t = today(), d = pdate(t).getDay(); S.week = monday(d === 0 || d === 6 ? addDays(t, 2) : t); })();
var app = document.getElementById('app');

function saveLocal(){ try{ localStorage.setItem(LS, JSON.stringify({sessions:S.sessions, config:S.config, plant:S.plant, ev:(S.evBy && S.evBy.local) || {}})); }catch(e){} }
function loadLocal(){ try{ var d = JSON.parse(localStorage.getItem(LS) || '{}'); S.sessions = d.sessions || {}; S.config = d.config || {}; S.plant = d.plant || null; S.evBy = {local:d.ev || {}}; evMerge(); }catch(e){} }
function clean(s){ var c = JSON.parse(JSON.stringify(s)); delete c.id; delete c.virtual; return c; }
async function saveSession(s){
  s.virtual = false; s.actualizado = Date.now();
  S.sessions[s.id] = s;
  if(!S.db){ saveLocal(); return; }
  var paths = [];
  if(!ME.owner){ if(!ME.uid || ME.teams.indexOf(s.equipo) < 0){ toast('No tienes acceso a este equipo.'); return; } paths = [sesCol(ME.uid)]; }
  else { paths = coachesOf(s.equipo).map(sesCol); if(!paths.length) paths = ['sesiones']; }
  try{
    for(var i = 0; i < paths.length; i++){ await S.db.collection(paths[i]).doc(s.id).set(clean(s)); (S.sesBy[paths[i]] = S.sesBy[paths[i]] || {})[s.id] = s; }
    S.src[s.id] = paths[0];
  }
  catch(e){ toast(e && e.code === 'invalid_argument' ? 'Tu acceso es de solo lectura: no se ha guardado.' : 'No se ha podido guardar. Comprueba la conexión.'); }
}
async function saveConfig(){
  if(!S.db){ saveLocal(); return; }
  if(!ME.owner) return; try{ await S.db.doc('config/equipos').set(JSON.parse(JSON.stringify(S.config))); }catch(e){ toast('No se ha podido guardar la configuración.'); }
}
function editing(){ var a = document.activeElement; return a && app.contains(a) && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName); }
var pendingRender = false;
function softRender(){ if(editing()){ pendingRender = true; return; } render(); }
document.addEventListener('focusout', function(){ setTimeout(function(){ if(pendingRender && !editing()){ pendingRender = false; render(); } }, 50); });

