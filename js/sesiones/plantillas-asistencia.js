'use strict';

/* ================= PLANTILLAS, ASISTENCIA Y GRUPOS ================= */
var ROSTER = {}; /* las plantillas viven en la base de datos (solo coordinación y el entrenador de cada equipo) */
function plantilla(tid){ var p = S.plant && S.plant[tid]; return Array.isArray(p) ? p : []; }
function asistentes(s){ var A = s.asis || {}; return plantilla(s.equipo).filter(function(j){ return !A[j.id]; }).concat(s.extra || []); }
function rng(seed){ var a = seed >>> 0; return function(){ a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function shuffle(arr, seed){ var r = rng(seed), a = arr.slice(); for(var i = a.length - 1; i > 0; i--){ var j = Math.floor(r() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
function split(N, k){ var out = [], base = Math.floor(N / k), r = N % k; for(var i = 0; i < k; i++) out.push(base + (i < r ? 1 : 0)); return out; }
function orgTexto(b){
  var o = {mode:'grupos', k:0, m:0, rng:0, gk:0, com:0, n0:0, ok:true};
  var g = (b.org || '').toLowerCase().replace(/^un\b/, '1').replace(/^dos\b/, '2').replace(/^tres\b/, '3'), mm;
  if(/pareja/.test(g)) o.m = 2;
  else if(/tr[ií]os/.test(g)) o.m = 3;
  else if(/perfil/.test(g)){ o.mode = 'filas'; o.k = 2; }
  else if((mm = g.match(/(\d+) equipos?(?: de (\d+))?/))){ o.mode = 'equipos'; o.k = +mm[1]; o.m = +mm[2] || 0; }
  else if((mm = g.match(/(\d+) grupos? de (\d+)/))){ o.k = +mm[1]; o.m = +mm[2]; }
  else if((mm = g.match(/grupos de (\d+)(?:-(\d+))?/))){ o.m = +mm[1]; o.rng = +mm[2] || 0; }
  else if((mm = g.match(/(\d+) grupos?/))){ o.k = +mm[1]; }
  else if((mm = g.match(/equipos de (\d+)/))){ o.mode = 'equipos'; o.k = 2; o.m = +mm[1]; }
  else if(/puestos/.test(g)) o.mode = 'todos';
  else o.ok = false;
  if(o.mode === 'equipos' && o.k < 2) o.mode = 'grupos';
  return o;
}
function tareaOrg(b){
  var o = {mode:'grupos', k:0, m:0, rng:0, gk:0, com:0, n0:0};
  if(!b) return o;
  if(b.s === 'cal'){ o.mode = 'todos'; return o; }
  var ot = orgTexto(b);
  if(b.d && b.d.p){
    var c0 = {a:0, b:0, c:0, p:0}; b.d.p.forEach(function(p){ if(c0[p[0]] != null) c0[p[0]]++; });
    if(ot.ok && !(c0.a && c0.b && ot.mode === 'equipos' && ot.k === 2)){ ot.gk = c0.p; ot.n0 = c0.a + c0.b + c0.c; return ot; }
    var c = {a:0, b:0, c:0, p:0}; b.d.p.forEach(function(p){ if(c[p[0]] != null) c[p[0]]++; });
    o.gk = c.p; o.n0 = c.a + c.b + c.c;
    if(c.a && c.b){ o.mode = 'equipos'; o.k = 2; o.com = c.c; o.m = Math.max(c.a, c.b); }
    else if(b.s === 'act'){ o.mode = 'todos'; }
    else o.m = o.n0;
    return o;
  }
  var g = (b.org || '').toLowerCase().replace(/^un\b/, '1').replace(/^dos\b/, '2'), mm;
  if(/pareja/.test(g)) o.m = 2;
  else if(/tr[ií]os/.test(g)) o.m = 3;
  else if(/perfil/.test(g)){ o.mode = 'filas'; o.k = 2; }
  else if((mm = g.match(/(\d+) equipos?(?: de (\d+))?/))){ o.mode = 'equipos'; o.k = +mm[1]; o.m = +mm[2] || 0; }
  else if((mm = g.match(/(\d+) grupos? de (\d+)/))){ o.k = +mm[1]; o.m = +mm[2]; }
  else if((mm = g.match(/grupos de (\d+)(?:-(\d+))?/))){ o.m = +mm[1]; o.rng = +mm[2] || 0; }
  else if((mm = g.match(/(\d+) grupos?/))){ o.k = +mm[1]; }
  else if((mm = g.match(/equipos de (\d+)/))){ o.mode = 'equipos'; o.k = 2; o.m = +mm[1]; }
  else if(/puestos/.test(g)) o.mode = 'todos';
  if(o.mode === 'equipos' && o.k < 2) o.mode = 'grupos';
  o.gk = b.s === 'par' ? 2 : hasGoal(b) ? (/doble área|portero/i.test(b.n) ? 2 : 1) : 0;
  return o;
}
function reparto(N, o){
  if(N <= 0) return {sizes:[], labels:[], com:0};
  if(o.mode === 'todos') return {sizes:[N], labels:['Todo el grupo'], com:0};
  if(o.mode === 'filas'){ var f = split(N, 2); return {sizes:f, labels:['Fila 1','Fila 2'], com:0}; }
  if(o.mode === 'equipos'){
    var k = o.k || 2, com = Math.min(o.com || 0, Math.max(0, N - 2 * k)), per = Math.floor((N - com) / k);
    if(per < 1){ per = Math.floor(N / k); com = 0; }
    com = N - per * k;
    while(com > Math.max(o.com || 0, 1) + 1 && com >= k){ per++; com -= k; }
    var L = 'ABCDEFG'.split('');
    var sz = [], lb = []; for(var i = 0; i < k; i++){ sz.push(per); lb.push('Equipo ' + L[i]); }
    if(com){ sz.push(com); lb.push(com === 1 ? 'Comodín' : 'Comodines'); }
    return {sizes:sz, labels:lb, com:com, per:per, k:k};
  }
  var kk = o.k, m = o.rng ? Math.round((o.m + o.rng) / 2) : o.m;
  if(m && (!kk || N < kk * m * 0.75 || N > kk * m * 1.3)) kk = Math.max(1, Math.round(N / m));
  if(!kk) kk = 1;
  if(m === 2 && N % 2 && kk * 2 > N) kk = Math.floor(N / 2) || 1;
  var s2 = split(N, kk);
  return {sizes:s2, labels:s2.map(function(_, i){ return kk === 1 ? 'Grupo' : (m === 2 ? 'Pareja ' : m === 3 ? 'Trío ' : 'Grupo ') + (i + 1); }), com:0};
}
function round5(v){ return Math.max(5, Math.round(v / 5) * 5); }
function planTarea(s, x){
  var b = BYID[x.bid]; if(!b || b.s === 'cal' || x.slot === 'cal') return null;
  var o = tareaOrg(b), pres = asistentes(s), gks = pres.filter(function(j){ return j.pt; }), campo = pres.filter(function(j){ return !j.pt; });
  var notas = [], porteros = [];
  if(o.gk){
    porteros = gks.slice(0, o.gk);
    if(gks.length > o.gk) notas.push('Porteros: ' + o.gk + ' en portería y ' + (gks.length - o.gk) + ' más; se turnan en cada serie.');
    else if(gks.length < o.gk) notas.push(gks.length ? 'Solo hay ' + gks.length + ' portero: la otra portería pasa a miniportería.' : 'Sin porteros hoy: se juega con miniporterías.');
  } else if(gks.length && o.mode !== 'todos'){ campo = campo.concat(gks); notas.push('Sin portería en este ejercicio: los porteros entran en los grupos.'); }
  else if(gks.length) campo = campo.concat(gks);
  var N = campo.length, r = reparto(N, o);
  var prev = o.mode === 'equipos' ? (o.m ? o.k + ' equipos de ' + o.m + (o.com ? ' + ' + o.com + ' comodín' + (o.com > 1 ? 'es' : '') : '') : o.k + ' equipos') : o.k && o.m ? o.k + ' grupos de ' + o.m : o.m ? 'grupos de ' + o.m + (o.rng ? '-' + o.rng : '') : o.k ? o.k + ' grupo' + (o.k > 1 ? 's' : '') : '';
  var hoy = '';
  if(o.mode === 'equipos' && r.k) hoy = r.k + ' equipos de ' + r.per + (r.com ? ' + ' + r.com + ' comodín' + (r.com > 1 ? 'es' : '') : '');
  else if(o.mode === 'todos') hoy = 'todo el grupo junto (' + N + ')';
  else hoy = r.sizes.length + ' ' + (r.sizes.length === 1 ? 'grupo' : 'grupos') + ' (' + r.sizes.join(', ') + ')';
  if(o.mode === 'equipos' && b.d && o.n0 && r.k === 2){
    var used = r.per * 2 + r.com, f = Math.sqrt(used / o.n0);
    if(Math.abs(f - 1) >= 0.1){ notas.push('Espacio ajustado a ' + round5(b.d.w * f) + ' × ' + round5(b.d.h * f) + ' m (previsto ' + b.d.w + ' × ' + b.d.h + ' m) para mantener el espacio por jugador.'); }
  } else if(o.mode === 'equipos' && o.m && r.per && r.per < o.m){ notas.push('Hay menos jugadores por equipo de lo previsto: reduce el espacio en proporción.'); }
  var sh = shuffle(campo, hash(s.id + x.k) + (x.mix || 0) * 7919), g = [], p = 0;
  r.sizes.forEach(function(n, i){ g.push([r.labels[i], sh.slice(p, p + n)]); p += n; });
  if(porteros.length) g.push(['Porteros', porteros.concat(gks.slice(o.gk))]);
  return {N:N, G:gks.length, prev:prev, hoy:hoy, notas:notas, grupos:g};
}
function nombreCorto(j){ var p = (j.n || '').trim().split(/\s+/); return (j.d ? j.d + ' · ' : '') + p[0] + (p[1] ? ' ' + p[1][0] + '.' : '') + (j.pt ? ' (P)' : ''); }
function espDe(x){ return x.esp || (BYID[x.bid] || {}).esp || ''; }
function lineas(t){ return esc(t || '').replace(/\n/g, '<br>'); }
function jugHtml(s, x, editable){ var h = planHtml(s, x, editable); return h ? '<div class="jug"><b>Jugadores</b>' + h + '</div>' : ''; }
function planHtml(s, x, editable){
  var pl = planTarea(s, x); if(!pl) return '';
  if(!plantilla(s.equipo).length && !(s.extra || []).length) return '<p class="note" style="margin:0">Añade la plantilla del equipo para que la plataforma reparta los grupos.</p>';
  var h = '<div class="plan"><b>Hoy, con la asistencia</b><p style="margin:2px 0 6px">' + pl.N + ' jugadores' + (pl.G ? ' · ' + pl.G + ' portero' + (pl.G > 1 ? 's' : '') : '') + ': <strong>' + esc(pl.hoy) + '</strong>' + (pl.prev ? ' <span class="note">(previsto: ' + esc(pl.prev) + ')</span>' : '') + '</p>';
  pl.notas.forEach(function(n){ h += '<p class="note" style="margin:0 0 4px">' + esc(n) + '</p>'; });
  h += '<details><summary>Ver grupos con nombres</summary><div class="grps">' + pl.grupos.map(function(g){ return '<div class="grp"><b>' + esc(g[0]) + ' (' + g[1].length + ')</b><span>' + g[1].map(function(j){ return esc(nombreCorto(j)); }).join('<br>') + '</span></div>'; }).join('') + '</div>' + (editable ? '<button type="button" class="btn ghost small" data-act="mix" data-k="' + x.k + '">Rehacer grupos</button>' : '') + '</details></div>';
  return h;
}
var AS_TXT = {'':'Presente', f:'Falta', j:'Falta'};
function asisHtml(s, editable){
  var pl = plantilla(s.equipo), A = s.asis || {}, ex = s.extra || [];
  var pres = asistentes(s), nf = Object.keys(A).filter(function(k){ return A[k] && pl.some(function(j){ return j.id === k; }); }).length;
  var g = pres.filter(function(j){ return j.pt; }).length;
  var h = '<details class="card asis"' + (s.fecha >= today() || !Object.keys(A).length ? ' open' : '') + '><summary><b style="font:600 14px/1 var(--display);text-transform:uppercase;letter-spacing:.05em;color:var(--muted)">Asistencia</b> <span class="asum">' + (pres.length - g) + ' de campo · ' + g + ' portero' + (g === 1 ? '' : 's') + (nf ? ' · ' + nf + ' ausencia' + (nf > 1 ? 's' : '') : '') + '</span></summary>';
  if(!pl.length) h += '<p class="note">Este equipo no tiene plantilla todavía. Añádela desde la pantalla del equipo.</p>';
  else {
    h += '<p class="note" style="margin:6px 0 8px">Todos salen como «Asiste». Si alguien no viene, cámbialo a «Ausente» en su desplegable: los ejercicios y los grupos se ajustan solos.</p><div class="asgrid">';
    h += pl.map(function(j){ var v = A[j.id] ? 'f' : ''; return '<label class="asb ' + (v ? 'f' : 'ok') + '"><span>' + esc(nombreCorto(j)) + '</span><select data-asis="' + esc(j.id) + '"' + (editable ? '' : ' disabled') + ' aria-label="Asistencia de ' + esc(j.n) + '"><option value=""' + (v ? '' : ' selected') + '>Asiste</option><option value="f"' + (v ? ' selected' : '') + '>Ausente</option></select></label>'; }).join('');
    h += '</div>';
    if(editable && nf) h += '<button type="button" class="btn ghost small" data-act="asisAll" style="margin-top:8px">Marcar a todos como que asisten</button>';
  }
  if(ex.length) h += '<p style="margin:10px 0 4px"><b>De otro equipo hoy</b></p><div class="asgrid">' + ex.map(function(j){ return '<button type="button" class="asb ok" data-act="rmExtra" data-j="' + esc(j.id) + '"' + (editable ? '' : ' disabled') + '><span>' + esc(nombreCorto(j)) + '</span><small>Quitar</small></button>'; }).join('') + '</div>';
  if(editable) h += '<div class="row" style="margin-top:10px;align-items:end"><div class="field" style="flex:1;min-width:160px"><label for="exn">Añadir jugador de otro equipo</label><input id="exn" placeholder="Nombre"></div><label class="ck"><input type="checkbox" id="exp"> Portero</label><button type="button" class="btn ghost small" data-act="addExtra">Añadir</button></div>';
  return h + '</details>';
}
function rosterHtml(t){
  var pl = plantilla(t.id), ed = !S.readOnly;
  var h = '<details class="card" style="margin-top:14px"' + keepD('pl-' + t.id) + '><summary><b style="font:600 18px/1 var(--display)">Plantilla · ' + pl.length + ' jugadores</b> <span class="note">(' + pl.filter(function(j){ return j.pt; }).length + ' porteros)</span></summary>';
  h += '<ul class="rl">' + pl.map(function(j){ return '<li><span>' + esc((j.d ? j.d + ' · ' : '') + j.n) + (j.pt ? ' <span class="pill">Portero</span>' : '') + '</span>' + (ed ? '<span><button type="button" class="btn ghost small" data-act="rGk" data-t="' + t.id + '" data-j="' + esc(j.id) + '">' + (j.pt ? 'Quitar portero' : 'Portero') + '</button> <button type="button" class="btn danger small" data-act="rDel" data-t="' + t.id + '" data-j="' + esc(j.id) + '">Quitar</button></span>' : '') + '</li>'; }).join('') + '</ul>';
  if(ed) h += '<div class="row" style="align-items:end"><div class="field" style="width:80px"><label for="rd">Dorsal</label><input id="rd" inputmode="numeric"></div><div class="field" style="flex:1;min-width:160px"><label for="rn">Nombre y apellidos</label><input id="rn"></div><label class="ck"><input type="checkbox" id="rp"> Portero</label><button type="button" class="btn ghost small" data-act="rAdd" data-t="' + t.id + '">Añadir</button></div>';
  return h + pasteHtml(t) + '</details>';
}
async function saveRoster(){
  var tid = S.rTid; if(!tid) return;
  if(!S.db){ saveLocal(); return; }
  var e = {l:JSON.parse(JSON.stringify(plantilla(tid))), t:Date.now()};
  try{
    if(ME.owner){
      S.pMaster[tid] = e; await S.db.doc('privado/plantillas').set(JSON.parse(JSON.stringify(S.pMaster)));
      var cs = coachesOf(tid); for(var i = 0; i < cs.length; i++){ (S.pCoach[cs[i]] = S.pCoach[cs[i]] || {})[tid] = e; await S.db.doc('cuentas/' + cs[i] + '/plantillas/' + tid).set(e); }
    } else {
      (S.pCoach[ME.uid] = S.pCoach[ME.uid] || {})[tid] = e; await S.db.doc('cuentas/' + ME.uid + '/plantillas/' + tid).set(e);
    }
  }catch(err){ toast('No se ha podido guardar la plantilla.'); }
}
function editRoster(tid, fn){ S.plant = S.plant || {}; S.rTid = tid; var l = plantilla(tid).map(function(j){ return Object.assign({}, j); }); S.plant[tid] = fn(l) || l; }
function recomputePlant(){
  var out = {};
  TEAMS.forEach(function(t){
    var best = S.pMaster[t.id] || null;
    Object.keys(S.pCoach).forEach(function(u){ var c = S.pCoach[u] && S.pCoach[u][t.id]; if(c && Array.isArray(c.l) && (!best || (c.t || 0) > (best.t || 0))) best = c; });
    if(best && Array.isArray(best.l)) out[t.id] = best.l;
  });
  S.plant = out;
}

