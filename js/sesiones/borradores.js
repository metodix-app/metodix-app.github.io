'use strict';

/* ================= BORRADORES ================= */
function tipoFor(tid, f){
  var t = team(tid), days = daysOn(t, f);
  if(days.indexOf(pdate(f).getDay()) < 0) return 'media';
  var order = days.map(function(d){ return (d + 6) % 7; }).sort(function(a, b){ return a - b; });
  if(order.length < 2) return 'media';
  var k = order.indexOf((pdate(f).getDay() + 6) % 7);
  return k === 0 ? 'post' : k === order.length - 1 ? 'pre' : 'media';
}
function estructura(t, f, tipo){
  var dow = pdate(f).getDay(), corta = t.dur < 90 || (t.cortos && t.cortos.indexOf(dow) >= 0);
  return ESTR[tipo + (corta ? '60' : '90')];
}
function prOk(b, pr){ return b.pr === pr || !!(b.prs && b.prs.indexOf(pr) >= 0); }
function hasGoal(b){ return !!(b.fin || (b.d && b.d.g && b.d.g.length)); }
var TIRO_SI = {cal02:1,cal03:1,cal04:1,cal05:1,cal07:1,cal13:1,cal16:1,cal17:1,cal25:1,mf_A019AC:1}, TIRO_NO = {fs08:1,cal29:1,cal35:1};
var TIRO_RE = /\btiro\b|\btira(n|r)? a (puerta|porter)|disparo|dispar(a|ar)\b|remat|chut|golpeo a (puerta|porter)|a porter[ií]a|miniporter|finalizar con|\bgol\b/i;
function tiro(b){ if(!b) return false; if(TIRO_NO[b.id]) return false; return !!(TIRO_SI[b.id] || hasGoal(b) || TIRO_RE.test([b.n, b.o, b.g].join(' '))); }
function slotOk(slot, b){
  if(!b) return true;
  if(slot === 'act' || slot === 'p1') return !tiro(b);
  if(slot === 'p2') return tiro(b);
  return true;
}
function repasoF11(s, x){ return s.tipo === 'post' && x.slot === 'cal' && /FIFA/.test(x.src || ''); }
function pic(b, small){ if(b.d) return diag(b.d, small); return b.img ? '<div class="diag img"><img src="'+esc(b.img)+'" alt="Diagrama: '+esc(b.n)+'" loading="lazy"></div>' : '<div class="diag"><p class="note" style="color:#fff;margin:0">Ejercicio sin diagrama.</p></div>'; }
function candidates(slot, etapa, pr, tipo){
  var R = candidates0(slot, etapa, pr, tipo);
  if(MODQ === 'sala'){
    var inR = {}; R.forEach(function(b){ inR[b.id] = 1; });
    var fit = function(b){ return (slot === 'p1' ? (b.s === 'rue' || b.s === 'pri') : slot === 'p2' ? b.s === 'pri' : b.s === slot) && slotOk(slot, b); };
    R = R.concat(BANK.filter(function(b){ return b.mod === 'sala' && !inR[b.id] && b.e.indexOf(etapa) >= 0 && fit(b); }));
  }
  return R.filter(function(b){ return slotOk(slot, b); });
}
function candidates0(slot, etapa, pr, tipo){
  var et = function(b){ return b.e.indexOf(etapa) >= 0 && modOk(b); };
  if(slot === 'cal'){ var lc = BANK.filter(function(b){ return b.s === 'cal' && et(b) && (tipo === 'post' ? b.post : b.pre); }); if(lc.length) return lc; }
  if(slot === 'par'){ var ap = BANK.filter(function(b){ return b.s === 'par' && et(b); }), mp = ap.filter(function(b){ return pr && prOk(b, pr); }); return mp.length >= 2 ? mp : ap; }
  if(slot === 'act' || slot === 'par' || slot === 'cal') return BANK.filter(function(b){ return b.s === slot && et(b); });
  var pri = BANK.filter(function(b){ return b.s === 'pri' && et(b) && prOk(b, pr); });
  if(slot === 'p1'){
    var simp = pri.filter(function(b){ return b.sv === 'a' && !tiro(b); }), sin = pri.filter(function(b){ return !b.sv && !tiro(b); });
    return simp.concat(sin, BANK.filter(function(b){ return b.s === 'rue' && et(b) && !tiro(b); }));
  }
  if(slot === 'p2'){
    var fin = pri.filter(function(b){ return tiro(b) && !b.sv; }).concat(pri.filter(function(b){ return tiro(b) && b.sv; }));
    var ex = BANK.filter(function(b){ return b.s === 'act' && et(b) && tiro(b); });
    return (fin.length ? fin : BANK.filter(function(b){ return b.s === 'pri' && et(b) && tiro(b); })).concat(ex);
  }
  return BANK.filter(function(b){ return b.s === slot && et(b); });
}
function fromBank(b, slot, dur, pr){
  var f = ficha(b);
  return {k:uid(), bid:b.id, slot:slot, nombre:b.n, dur:dur, obj:b.o, org:b.g.replace('{regla}', REGLA[pr] || REGLA.jc), cons:b.c, esp:b.esp || '', fic:f, carga:b.ser ? b.ser : carga(dur, f.di), src:b.src ? b.src+(b.cat ? ' · '+b.cat : '') : '', dec:'pend'};
}
function club(list){
  if(MODQ === 'sala'){ var sp = list.filter(function(b){ return b.mod === 'sala'; }); if(sp.length) return sp.concat(list.filter(function(b){ return b.mod === 'ambos'; })); }
  return list;
}
function makeDraft(tid, f, tipo){
  var prevQ = MODQ; MODQ = (team(tid) || {}).mod || null;
  try{ return makeDraft0(tid, f, tipo); } finally { MODQ = prevQ; }
}
function makeDraft0(tid, f, tipo){
  var t = team(tid), mi = mesoFor(f), m = mi.m, seed = hash(tid + f), ps = ['pm','pf','pa','sb','ap','rp'];
  tipo = tipo || tipoFor(tid, f);
  var pm = m.p === 'jc' || m.p === 'co' ? ps[seed % ps.length] : m.p;
  var psec = m.sp || (m.p === 'jc' || m.p === 'co' ? ps[(seed + 3) % ps.length] : pm);
  var regla = m.p === 'jc' || m.p === 'co' ? m.p : pm;
  var used = {}, count = {};
  var tareas = estructura(t, f, tipo).map(function(sl){
    var pr = (sl[0] === 'p1' || sl[0] === 'p2') ? (sl[2] === 's' ? psec : pm) : sl[0] === 'par' ? pm : null;
    var c = candidates(sl[0], t.e, pr, tipo), free = club(c.filter(function(b){ return !used[b.id]; }));
    if(!free.length && pr !== pm) free = club(candidates(sl[0], t.e, pm, tipo).filter(function(b){ return !used[b.id]; }));
    if(!free.length) free = c;
    var k = count[sl[0]] = (count[sl[0]] || 0) + 1;
    var off = ({post:0, media:1, pre:2})[tipo] + Math.floor(pdate(f).getTime() / 604800000);
    var b = free.length ? free[(off + k - 1 + (sl[0] === 'act' || sl[0] === 'par' || sl[0] === 'cal' ? seed : 0)) % free.length] : null;
    if(!b) return null;
    used[b.id] = 1;
    var x = fromBank(b, sl[0], sl[1], regla); if(pr) x.prin = pr; return x;
  }).filter(Boolean);
  var objs = [];
  if(tipo === 'post') objs.push('Recuperar del esfuerzo del partido y corregir lo visto en él.');
  objs.push(OBJP[pm]);
  if(psec !== pm && tipo !== 'media') objs.push(OBJP[psec]);
  objs.push('Finalizar las acciones aplicando el principio trabajado.');
  if(tipo === 'pre'){ objs.push('Ensayar las acciones a balón parado a favor y en contra.'); objs.push('Aplicar lo trabajado en situación de partido con menos volumen.'); }
  return {id: tid + '_' + f, equipo:tid, fecha:f, meso:m.id, pr:m.p, prTarea:pm, prSec:psec, tipo:tipo, objs:objs, paron:mi.paron, estado:'borrador', tareas:tareas, virtual:true, v:EST_V, creado:Date.now()};
}
function sessionFor(tid, f){ return S.sessions[tid + '_' + f] || (sinPlan() ? null : makeDraft(tid, f)); }
function sinPlan(){ return !MESOS.length; }
function weekDates(tid, mon){
  var t = team(tid), days = sinPlan() ? [] : daysOn(t, mon), out = [];
  for(var i = 0; i < 7; i++){ var f = addDays(mon, i), dow = pdate(f).getDay(); if(days.indexOf(dow) >= 0) out.push(f); }
  Object.keys(S.sessions).forEach(function(id){ var s = S.sessions[id]; if(s.equipo === tid && s.fecha >= mon && s.fecha <= addDays(mon, 6) && out.indexOf(s.fecha) < 0) out.push(s.fecha); });
  return out.sort();
}
function planState(s){
  if(s.estado !== 'confirmada' || !s.confirmado) return null;
  var c = ymd(new Date(s.confirmado));
  if(c < s.fecha) return {k:'ok', t:'Confirmada con antelación'};
  if(c === s.fecha) return {k:'mid', t:'Confirmada el mismo día'};
  return {k:'bad', t:'Confirmada después del entrenamiento'};
}
function statusPills(s){
  var h = '';
  if(s.estado !== 'confirmada'){
    var pend = (s.tareas||[]).filter(function(t){ return t.dec === 'pend'; }).length;
    h += '<span class="pill gold">Borrador · '+(s.virtual ? 'sin revisar' : pend + ' por decidir')+'</span>';
    if(s.fecha < today()) h += '<span class="pill bad">Sin confirmar</span>';
  } else {
    var p = planState(s); if(p) h += '<span class="pill '+p.k+'">'+p.t+'</span>';
    if(s.fecha <= today()){
      var n = s.tareas.filter(function(t){ return t.val; }).length, tot = s.tareas.length;
      h += '<span class="pill '+(n === tot ? 'ok' : n ? 'mid' : 'bad')+'">Valorados '+n+'/'+tot+'</span>';
    }
  }
  return h;
}




var EST_V = 2;
function ajusta(s){
  var prevQ = MODQ; MODQ = s && team(s.equipo) ? team(s.equipo).mod : null;
  try{ return ajusta0(s); } finally { MODQ = prevQ; }
}
function ajusta0(s){
  if(!s || (s.v || 0) >= EST_V || !Array.isArray(s.tareas)) return false;
  var t = team(s.equipo); if(!t) return false;
  var tipo = s.tipo || tipoFor(t.id, s.fecha), est = estructura(t, s.fecha, tipo); if(!est) return false;
  var pool = s.tareas.slice(), out = [], draft = null;
  est.forEach(function(e){
    var i = -1; for(var q = 0; q < pool.length; q++){ if(pool[q].slot === e[0]){ i = q; break; } }
    if(i >= 0){
      var x = pool.splice(i, 1)[0]; x.dur = e[1];
      var bx = BYID[x.bid]; if(bx && !bx.ser && /^\d+ × /.test(x.carga || '')) x.carga = carga(x.dur, x.fic && x.fic.di);
      if(/^Continuo, \d+ min$/.test(x.carga || '')) x.carga = 'Continuo, ' + x.dur + ' min';
      out.push(x);
    } else {
      var used = out.concat(pool).map(function(z){ return z.bid; }), prx = e[2] === 's' ? (s.prSec || s.pr) : (s.prTarea || s.pr);
      var alt = club(candidates(e[0], t.e, prx, tipo).filter(function(b){ return used.indexOf(b.id) < 0; })), nx = null;
      if(alt.length) nx = fromBank(alt[hash(s.id + e[0] + out.length) % alt.length], e[0], e[1], prx);
      if(!nx){ if(!draft) draft = makeDraft(t.id, s.fecha, tipo); var cand = draft.tareas.filter(function(d){ return d.slot === e[0] && used.indexOf(d.bid) < 0; }); nx = cand[cand.length - 1]; }
      if(nx){ nx = JSON.parse(JSON.stringify(nx)); nx.k = uid(); nx.dur = e[1]; nx.dec = 'pend'; out.push(nx); }
    }
  });
  var ci = -1; for(var w = 0; w < out.length; w++){ if(out[w].slot === 'cal'){ ci = w; break; } } if(ci < 0) ci = out.length;
  Array.prototype.splice.apply(out, [ci, 0].concat(pool));
  s.tareas = out; s.v = EST_V; return true;
}
function ajustaTiro(s){
  if(!s || s.estado === 'confirmada' || s.fecha < today() || !Array.isArray(s.tareas)) return false;
  var t = team(s.equipo); if(!t) return false;
  var prevQ = MODQ, ch = false; MODQ = t.mod || null;
  try{
    s.tareas.forEach(function(x, i){
      var b = BYID[x.bid]; if(!b || slotOk(x.slot, b)) return;
      var used = s.tareas.map(function(z){ return z.bid; }), prx = x.prin || s.prTarea || s.pr;
      var alt = club(candidates(x.slot, t.e, prx, s.tipo).filter(function(c){ return used.indexOf(c.id) < 0; }));
      if(!alt.length) return;
      var nx = fromBank(alt[hash(s.id + x.slot + i) % alt.length], x.slot, x.dur, prx); if(x.prin) nx.prin = x.prin;
      s.tareas[i] = nx; ch = true;
    });
  } finally { MODQ = prevQ; }
  return ch;
}
function ajustaTodas(){
  if(S.readOnly) return;
  Object.keys(S.sessions).forEach(function(id){
    var s = JSON.parse(JSON.stringify(S.sessions[id]));
    var a = ajusta(s), b = ajustaTiro(s);
    if(a || b){ s.id = id; saveSession(s); }
  });
}
var CAL_MAX = 5;
function normaliza(s){
  var ch = ajusta(s);
  (s.tareas || []).forEach(function(x){
    if(x.slot === 'cal' && (+x.dur || 0) > CAL_MAX){
      var sobra = x.dur - CAL_MAX; x.dur = CAL_MAX; if(/^Continuo, \d+ min$/.test(x.carga || '')) x.carga = 'Continuo, ' + CAL_MAX + ' min';
      var dest = s.tareas.filter(function(t){ return t.slot === 'p2'; })[0] || s.tareas.filter(function(t){ return t.slot !== 'cal'; }).slice(-1)[0];
      if(dest){ dest.dur = (+dest.dur || 0) + sobra; if(/^\d+ × \d+′/.test(dest.carga || '')){ var bb = BYID[dest.bid]; if(bb && !bb.ser) dest.carga = carga(dest.dur, dest.fic && dest.fic.di); } }
      ch = true;
    }
  });
  return ch;
}
var PROG = {
  act:['Ritmo suave, buscando la técnica correcta.', 'Más ritmo, sin perder precisión.', 'Más velocidad de ejecución y menos tiempo para decidir.', 'Máxima intensidad o en competición entre grupos.'],
  p1:['Toques libres, espacio amplio y oposición pasiva o poca presión.', 'Oposición activa y máximo dos toques.', 'Menos espacio o menos tiempo para jugar.', 'Con la condición del principio: {regla}.'],
  p2:['Sin oposición o con oposición pasiva: automatizar la acción y la finalización.', 'Oposición en inferioridad de los defensores.', 'Oposición real en igualdad.', 'Oposición real con la condición del principio: {regla}.'],
  par:['Regla obligatoria: {regla}.', 'La regla ya no es obligatoria, pero puntúa doble.', 'Partido libre: se comprueba si el principio aparece sin regla.'],
  ana:['Ritmo medio, cuidando la técnica y la orientación del cuerpo.', 'Más velocidad de ejecución.', 'A uno o dos toques y con la máxima precisión.', 'Competición entre grupos.'],
  abp:['Sin oposición: aprender la rutina y el puesto de cada uno.', 'Oposición pasiva.', 'Oposición real: la defensa suma un punto si despeja o recupera.'],
  fis:['Intensidad media para coger el gesto.', 'Intensidad alta.', 'Máxima intensidad respetando las pausas.', 'Máxima intensidad en competición.']
};
function seriesN(x){
  var c = String(x.carga || ''), m;
  if((m = c.match(/(\d+)\s*series?/i))) return +m[1];
  if((m = c.match(/(\d+)\s*×/))) return +m[1];
  if((m = c.match(/(\d+)\s*rep\w*\s+de\s+\d+/i))) return +m[1];
  return 1;
}
function esOleada(x){
  var t = [x.nombre, x.org, x.carga].join(' ');
  if(/oleada|relevo|cada (pareja|trío|grupo) realizar[áa] un ataque/i.test(t)) return true;
  var c = String(x.carga || '');
  return /\d+\s*(rep\w*|series?)\b/i.test(c) && !/\d+\s*(rep\w*|series?)\s+de\s+\d+/i.test(c) && !/×/.test(c);
}
function progresion(x, s){
  if(Array.isArray(x.prog) && x.prog.length) return x.prog.map(function(t, i){ return {lab:'Serie ' + (i + 1), txt:t}; });
  if(x.slot === 'cal') return null;
  var n = seriesN(x); if(n < 2 || esOleada(x)) return null;
  var bb0 = BYID[x.bid];
  var key = bb0 && bb0.sinop && x.slot !== 'act' ? 'ana' : x.slot === 'p1' || x.slot === 'rue' ? 'p1' : x.slot === 'p2' || x.slot === 'pri' ? 'p2' : x.slot;
  var L = PROG[key]; if(!L) return null;
  var regla = REGLA[x.prin] || REGLA[s && (s.prTarea || s.pr)] || REGLA.jc, out = [];
  var B = Math.min(n, L.length), base = Math.floor(n / B), extra = n % B, ini = 1;
  for(var i = 0; i < B; i++){
    var idx = B === L.length ? i : Math.round(i * (L.length - 1) / (B - 1));
    var cnt = base + (i < extra ? 1 : 0), fin = ini + cnt - 1;
    out.push({lab: cnt === 1 ? 'Serie ' + ini : 'Series ' + ini + (cnt === 2 ? ' y ' : ' a ') + fin, txt: L[idx].replace('{regla}', regla)});
    ini = fin + 1;
  }
  return out;
}
function progHtml(x, s){
  var p = progresion(x, s); if(!p) return '';
  return '<p><b>Progresión por series</b></p><ol class="prog">' + p.map(function(t){ return '<li><span>' + esc(t.lab) + ':</span> ' + esc(t.txt) + '</li>'; }).join('') + '</ol>';
}


