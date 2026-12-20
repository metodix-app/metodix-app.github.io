'use strict';

/* ================= EVALUACIÓN INDIVIDUAL (0 a 10) =================
   Ficha de cada jugador de la plantilla con notas de 0 a 10 por aspecto y «No aplica».
   Dónde se guarda:
     · el entrenador → cuentas/<su id>/evaluaciones/<id>   (solo él y coordinación)
     · coordinación  → privado/evaluaciones/<id> y una copia de solo lectura
                        en la cuenta de cada entrenador del equipo. */
var EV_AREAS = [
  {id:'tec',nombre:'Técnica',aspectos:[['tec_ctrl','Control orientado'],['tec_pc','Pase corto'],['tec_pl','Pase largo y cambio de orientación'],['tec_cond','Conducción'],['tec_reg','Regate y 1 contra 1'],['tec_tiro','Tiro y finalización'],['tec_lat','Pierna no dominante y juego hacia los dos lados']]},
  {id:'cb',nombre:'Con balón',aspectos:[['cb_perfil','Perfil y orientación al recibir'],['cb_mira','Mira antes de recibir'],['cb_dec','Toma de decisiones'],['cb_desm','Desmarque y apoyos'],['cb_3h','Pared y tercer hombre'],['cb_esp','Amplitud y profundidad']]},
  {id:'sb',nombre:'Sin balón',aspectos:[['sb_ptp','Presión tras pérdida'],['sb_repl','Repliegue y posicionamiento defensivo'],['sb_marc','Marcaje y anticipación'],['sb_1x1','Duelo defensivo 1 contra 1']]},
  {id:'fis',nombre:'Física',aspectos:[['fis_vel','Velocidad y aceleración'],['fis_res','Resistencia'],['fis_coord','Coordinación y agilidad'],['fis_fza','Fuerza y salto (desde Infantil)']]},
  {id:'psi',nombre:'Psicológica',aspectos:[['psi_conc','Concentración'],['psi_conf','Confianza y gestión del error'],['psi_comp','Competitividad e intensidad']]},
  {id:'soc',nombre:'Social',aspectos:[['soc_act','Actitud y compromiso'],['soc_comp','Compañerismo y comunicación'],['soc_resp','Respeto']]},
  {id:'por',nombre:'Portero',gk:1,aspectos:[['por_bloc','Blocaje y desvío'],['por_sal','Salidas y 1 contra 1'],['por_pie','Juego con el pie y saque'],['por_col','Colocación']]}
];
function evAreasFor(j){ return EV_AREAS.filter(function(a){ return !a.gk || (j && j.pt); }); }
S.evBy = {}; S.evSrc = {};
function evMean(a){ var v = a.filter(function(x){ return typeof x === 'number'; }); return v.length ? v.reduce(function(s,x){ return s+x; },0)/v.length : null; }
function evAreas(ev, j){ return EV_AREAS.map(function(a){ return ev && (!a.gk || !j || j.pt) ? evMean(a.aspectos.map(function(x){ return ev.notas ? ev.notas[x[0]] : null; })) : null; }); }
function evOverall(ev, j){ return evMean(evAreas(ev, j)); }
function evPick(vals, j){ return EV_AREAS.map(function(a,i){ return (!a.gk || (j && j.pt)) ? vals[i] : undefined; }).filter(function(v){ return v !== undefined; }); }
function evFmt(n){ return n == null ? '–' : (Math.round(n*10)/10).toFixed(1).replace('.',','); }
function evLabel(v){ return v === 'na' ? 'N/A' : (typeof v === 'number' ? v : '–'); }
function evFecha(s){ if(!s) return 'Sin fecha'; var m = ['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'], p = s.split('-'); return p.length === 3 ? (+p[2]) + ' ' + m[(+p[1])-1] + ' ' + p[0] : s; }
function evMerge(){
  var all = {}, src = {};
  Object.keys(S.evBy).forEach(function(p){
    var m = S.evBy[p] || {};
    Object.keys(m).forEach(function(id){
      var e = m[id], o = all[id];
      if(!o || (o.copia && !e.copia) || (!!o.copia === !!e.copia && (e.act || 0) > (o.act || 0))){ all[id] = e; src[id] = p; }
    });
  });
  S.evals = all; S.evSrc = src;
}
function evalsOf(tid, jid){
  return Object.keys(S.evals || {}).map(function(k){ return S.evals[k]; }).filter(function(e){ return e.t === tid && e.j === jid; })
    .sort(function(a,b){ return String(b.fecha||'').localeCompare(String(a.fecha||'')) || ((b.creado||0) - (a.creado||0)); });
}
function evWatch(p){
  if(!S.db || SUBS[p]) return;
  SUBS[p] = S.db.collection(p).onSnapshot(function(snap){
    var m = {}; snap.docs.forEach(function(d){ m[d.id] = Object.assign({}, d.data(), {id:d.id}); });
    S.evBy[p] = m; evMerge(); if(S.ready && S.view.name !== 'evaluar') softRender();
  }, function(){});
}
function evCanEdit(e){
  if(S.readOnly) return false;
  if(!e) return true;
  if(ME.owner) return true;
  return !e.copia && S.evSrc[e.id] === 'cuentas/' + ME.uid + '/evaluaciones';
}
async function evSave(e){
  e = JSON.parse(JSON.stringify(e)); e.act = Date.now(); delete e.copia;
  if(!S.db){ (S.evBy.local = S.evBy.local || {})[e.id] = e; evMerge(); saveLocal(); return; }
  var src = S.evSrc[e.id], path;
  if(src && src.indexOf('cuentas/') === 0 && ME.owner && !(S.evals[e.id] || {}).copia) path = src;
  else path = ME.owner ? 'privado/evaluaciones' : 'cuentas/' + ME.uid + '/evaluaciones';
  await S.db.collection(path).doc(e.id).set(e);
  (S.evBy[path] = S.evBy[path] || {})[e.id] = e;
  if(ME.owner && path === 'privado/evaluaciones'){
    var cs = coachesOf(e.t), cp = Object.assign({}, e, {copia:1});
    for(var i = 0; i < cs.length; i++){ var pc = 'cuentas/' + cs[i] + '/evaluaciones'; await S.db.collection(pc).doc(e.id).set(cp); (S.evBy[pc] = S.evBy[pc] || {})[e.id] = cp; }
  }
  evMerge();
}
async function evDelete(id){
  if(!S.db){ if(S.evBy.local) delete S.evBy.local[id]; evMerge(); saveLocal(); return; }
  var paths = Object.keys(S.evBy).filter(function(p){ return S.evBy[p] && S.evBy[p][id]; });
  if(!ME.owner) paths = paths.filter(function(p){ return p === 'cuentas/' + ME.uid + '/evaluaciones'; });
  for(var i = 0; i < paths.length; i++){ await S.db.collection(paths[i]).doc(id).delete(); delete S.evBy[paths[i]][id]; }
  evMerge();
}
function evRadar(vals, prev, areas){
  areas = areas || EV_AREAS;
  var n = vals.length, cx = 180, cy = 140, R = 96, out = '';
  function pt(i, v){ var a = -Math.PI/2 + i*2*Math.PI/n, r = R*(v||0)/10; return [cx + r*Math.cos(a), cy + r*Math.sin(a)]; }
  function poly(vs){ return vs.map(function(v,i){ var p = pt(i, v); return p[0].toFixed(1)+','+p[1].toFixed(1); }).join(' '); }
  [2,4,6,8,10].forEach(function(k){ out += '<polygon points="'+poly(vals.map(function(){ return k; }))+'" fill="none" stroke="rgba(14,27,61,'+(k===10?.45:.18)+')" stroke-width="1"/>'; });
  vals.forEach(function(_,i){ var p = pt(i,10); out += '<line x1="'+cx+'" y1="'+cy+'" x2="'+p[0].toFixed(1)+'" y2="'+p[1].toFixed(1)+'" stroke="rgba(14,27,61,.18)"/>'; });
  if(prev && prev.some(function(v){ return v != null; })) out += '<polygon points="'+poly(prev)+'" fill="none" stroke="var(--navy)" stroke-width="1.5" stroke-dasharray="5 4"/>';
  out += '<polygon points="'+poly(vals)+'" fill="var(--gold)" fill-opacity=".55" stroke="var(--gold-deep)" stroke-width="2.5" stroke-linejoin="round"/>';
  vals.forEach(function(v,i){
    if(v != null){ var p = pt(i,v); out += '<circle cx="'+p[0].toFixed(1)+'" cy="'+p[1].toFixed(1)+'" r="3.5" fill="var(--gold-deep)"/>'; }
    var a = -Math.PI/2 + i*2*Math.PI/n, c = Math.cos(a), s = Math.sin(a);
    var lx = cx + (R+14)*c, ly = cy + (R+14)*s + (s < -0.5 ? -14 : s > 0.5 ? 14 : -2);
    var anchor = c > 0.3 ? 'start' : c < -0.3 ? 'end' : 'middle';
    out += '<text x="'+lx.toFixed(1)+'" y="'+ly.toFixed(1)+'" text-anchor="'+anchor+'" font-size="13" font-weight="600" fill="var(--muted)">'+esc(areas[i].nombre)+'</text>';
    out += '<text x="'+lx.toFixed(1)+'" y="'+(ly+16).toFixed(1)+'" text-anchor="'+anchor+'" font-size="16" font-weight="700" fill="var(--ink)">'+evFmt(v)+'</text>';
  });
  return '<svg class="radar" viewBox="0 0 360 290" role="img" aria-label="Perfil por áreas: '+esc(areas.map(function(a,i){ return a.nombre+' '+evFmt(vals[i]); }).join(', '))+'">'+out+'</svg>';
}
function evBars(vals){ return '<span class="pbars" aria-hidden="true">'+vals.map(function(v){ return v == null ? '<i class="nil"></i>' : '<i style="height:'+Math.max(2, Math.round(v*3))+'px"></i>'; }).join('')+'</span>'; }
function evPlayer(tid, jid){ return plantilla(tid).filter(function(j){ return j.id === jid; })[0]; }

/* Tarjeta en la pantalla del equipo */
function evCard(t){
  var pl = plantilla(t.id);
  var h = '<details class="card ev" style="margin-top:14px"' + keepD('ev-' + t.id) + '><summary><b style="font:600 18px/1 var(--display)">Evaluación individual (0 a 10)</b> <span class="note">' + pl.filter(function(j){ return evalsOf(t.id, j.id).length; }).length + ' de ' + pl.length + ' evaluados</span></summary>';
  if(!pl.length) return h + '<p class="note">Añade primero la plantilla del equipo.</p></details>';
  h += '<ul class="plist">' + pl.slice().sort(function(a,b){ return (+a.d || 999) - (+b.d || 999) || String(a.n).localeCompare(String(b.n), 'es'); }).map(function(j){
    var ev = evalsOf(t.id, j.id)[0];
    return '<li><button type="button" class="prow" data-ev="ver" data-t="' + t.id + '" data-j="' + esc(j.id) + '"><span class="pnum">' + esc(j.d || '–') + '</span><span><span class="pname">' + esc(j.n) + '</span><span class="psub">' + (j.pt ? 'Portero · ' : '') + (ev ? 'Última: ' + evFecha(ev.fecha) : 'Sin evaluar') + '</span></span>' + evBars(evPick(evAreas(ev, j), j)) + '<span class="pavg">' + evFmt(evOverall(ev, j)) + '</span></button></li>';
  }).join('') + '</ul>';
  h += '<div class="row"><button type="button" class="btn ghost small" data-ev="tabla" data-t="' + t.id + '">Tabla del equipo</button></div>';
  return h + '</details>';
}

/* Ficha del jugador */
function vEvJugador(){
  var v = S.view, t = team(v.t), j = evPlayer(v.t, v.j);
  if(!t || !j){ S.view = {name:'home'}; return vHome(); }
  var evs = evalsOf(v.t, v.j), ev = evs.filter(function(e){ return e.id === v.evId; })[0] || evs[0];
  var prev = ev ? evs[evs.indexOf(ev)+1] : null, ars = evAreasFor(j), am = evPick(evAreas(ev, j), j), pm = prev ? evPick(evAreas(prev, j), j) : null;
  var h = '<div class="subbar"><div class="inner"><button type="button" data-ev="volver">‹ Volver</button><span class="ttl">' + esc(t.n) + ' · Evaluación</span></div></div><main class="inner ev"><div class="evgrid"><div>';
  h += '<section class="cromo"><div class="cromo-top">' + (j.d ? '<span class="dorsal" aria-label="Dorsal ' + esc(j.d) + '">' + esc(j.d) + '</span>' : '') +
    '<div class="cromo-id"><h2>' + esc(j.n) + '</h2><p>' + esc([t.n, j.pt ? 'Portero' : ''].filter(Boolean).join(' · ')) + '</p></div><div class="media"><b>' + evFmt(evOverall(ev, j)) + '</b><span>Media</span></div></div>';
  h += evRadar(am, pm, ars);
  if(ev) h += '<div class="legend"><span><i></i>' + evFecha(ev.fecha) + '</span>' + (prev ? '<span><i class="prev"></i>' + evFecha(prev.fecha) + '</span>' : '') + '</div>';
  h += '</section>';
  if(!S.readOnly) h += '<div class="row" style="margin:14px 0"><button type="button" class="btn" data-ev="nueva">Nueva evaluación</button></div>';
  h += '</div><div>';
  if(!ev) h += '<div class="empty" style="margin-top:0"><strong>Sin evaluaciones todavía</strong>Crea la primera para ver su perfil por áreas.</div>';
  else {
    h += '<section class="card"><h3 class="evh">Áreas</h3>';
    ars.forEach(function(a,i){
      var d = (pm && am[i] != null && pm[i] != null) ? am[i]-pm[i] : null;
      var dt = d == null ? '' : (Math.abs(d) < 0.05 ? '=' : (d > 0 ? '+' : '−') + evFmt(Math.abs(d)));
      h += '<div class="abar"><span class="nm">' + esc(a.nombre) + '</span><span class="track"><i style="width:' + ((am[i]||0)*10) + '%"></i></span><span class="v">' + evFmt(am[i]) + '</span><span class="d">' + dt + '</span></div>';
    });
    ars.forEach(function(a){
      h += '<details class="evd"><summary>' + esc(a.nombre) + ' al detalle <span>' + a.aspectos.length + ' aspectos</span></summary>' + a.aspectos.map(function(x){
        var val = ev.notas ? ev.notas[x[0]] : null;
        return '<div class="asprow"><span>' + esc(x[1]) + '</span><span class="track"><i style="width:' + ((typeof val === 'number' ? val : 0)*10) + '%"></i></span><b>' + evLabel(val) + '</b></div>';
      }).join('') + '<div style="height:10px"></div></details>';
    });
    h += '</section>';
    if(ev.fortalezas || ev.mejorar || ev.objetivo) h += '<section class="card obs" style="margin-top:14px"><h3 class="evh">Observaciones</h3>' + (ev.fortalezas ? '<p><b>Puntos fuertes</b>' + esc(ev.fortalezas) + '</p>' : '') + (ev.mejorar ? '<p><b>A mejorar</b>' + esc(ev.mejorar) + '</p>' : '') + (ev.objetivo ? '<p><b>Objetivo</b>' + esc(ev.objetivo) + '</p>' : '') + '</section>';
    h += '<section class="card" style="margin-top:14px"><h3 class="evh">Evaluaciones guardadas</h3><ul class="hist">' + evs.map(function(e){
      var ed = evCanEdit(e);
      return '<li><button type="button" class="sel" data-ev="pick" data-id="' + esc(e.id) + '" aria-current="' + (e === ev) + '">' + evFecha(e.fecha) + (e.autorN ? ' · ' + esc(e.autorN) : '') + '</button><span class="hv">' + evFmt(evOverall(e, j)) + '</span>' +
        (ed ? '<button type="button" class="linkbtn" data-ev="editar" data-id="' + esc(e.id) + '">Editar</button><button type="button" class="linkbtn danger" data-ev="borrar" data-id="' + esc(e.id) + '">' + (S.evConfirm === e.id ? 'Confirmar' : 'Eliminar') + '</button>' : '') + '</li>';
    }).join('') + '</ul></section>';
  }
  return h + '</div></div></main>';
}

/* Formulario de evaluación */
function vEvaluar(){
  var d = S.view.d, t = team(d.t), j = evPlayer(d.t, d.j) || {n:''};
  var h = '<div class="subbar"><div class="inner"><button type="button" data-ev="cancelar">‹ Cancelar</button><span class="ttl">' + esc(j.n) + '</span></div></div><main class="inner ev" style="padding-bottom:120px">';
  h += '<div class="field" style="margin-top:16px;max-width:260px"><label for="ev-fecha">Fecha de la evaluación</label><input id="ev-fecha" type="date" data-evf="fecha" value="' + esc(d.fecha) + '"></div>';
  h += '<p class="note">' + (d.prefill ? 'Parte de las notas de su última evaluación: cambia solo lo que haya variado. ' : 'Toca una nota del 0 al 10. ') + 'Lo que marques como «No aplica» o dejes sin valorar no cuenta en las medias.</p>';
  var am = evAreas(d, j);
  EV_AREAS.forEach(function(a,i){
    if(a.gk && !j.pt) return;
    h += '<section class="area"><div class="area-head"><h3>' + esc(a.nombre) + '</h3><span data-area-mean="' + i + '">' + evFmt(am[i]) + '</span></div>';
    a.aspectos.forEach(function(x){
      var v = d.notas[x[0]], segs = '';
      for(var n = 0; n <= 10; n++) segs += '<button type="button" role="radio" class="seg' + (typeof v === 'number' && n <= v ? ' on' : '') + (v === n ? ' cur' : '') + '" aria-checked="' + (v === n) + '" aria-label="' + n + '" data-ev="nota" data-asp="' + x[0] + '" data-n="' + n + '">' + n + '</button>';
      h += '<div class="asp" data-asp-row="' + x[0] + '"><div class="asp-head"><span class="asp-name">' + esc(x[1]) + '</span><button type="button" class="na" data-ev="na" data-asp="' + x[0] + '" aria-pressed="' + (v === 'na') + '">No aplica</button><span class="asp-val">' + evLabel(v) + '</span></div><div class="segs" role="radiogroup" aria-label="' + esc(x[1]) + '">' + segs + '</div></div>';
    });
    h += '</section>';
  });
  h += '<div style="margin-top:24px;display:grid;gap:12px">' +
    '<div class="field"><label for="ev-fo">Puntos fuertes</label><textarea id="ev-fo" rows="3" data-evf="fortalezas">' + esc(d.fortalezas) + '</textarea></div>' +
    '<div class="field"><label for="ev-me">A mejorar</label><textarea id="ev-me" rows="3" data-evf="mejorar">' + esc(d.mejorar) + '</textarea></div>' +
    '<div class="field"><label for="ev-ob">Objetivo para el próximo periodo</label><textarea id="ev-ob" rows="3" data-evf="objetivo">' + esc(d.objetivo) + '</textarea></div></div>';
  h += '</main><div class="savebar"><div class="inner"><button type="button" class="btn navy" style="width:100%" data-ev="guardar"' + (S.evBusy ? ' disabled' : '') + '>Guardar evaluación</button></div></div>';
  return h;
}
function evPaintRow(asp){
  var d = S.view.d, row = document.querySelector('[data-asp-row="' + asp + '"]'); if(!row) return render();
  var v = d.notas[asp];
  row.querySelectorAll('.seg').forEach(function(b){ var n = +b.dataset.n; b.classList.toggle('on', typeof v === 'number' && n <= v); b.classList.toggle('cur', v === n); b.setAttribute('aria-checked', String(v === n)); });
  row.querySelector('.na').setAttribute('aria-pressed', String(v === 'na'));
  row.querySelector('.asp-val').textContent = evLabel(v);
  var am = evAreas(d, evPlayer(d.t, d.j)); document.querySelectorAll('[data-area-mean]').forEach(function(el){ el.textContent = evFmt(am[+el.dataset.areaMean]); });
}

/* Tabla del equipo */
function vEvTabla(){
  var t = team(S.view.t); if(!t){ S.view = {name:'home'}; return vHome(); }
  var rows = plantilla(t.id).map(function(j){ var ev = evalsOf(t.id, j.id)[0]; return {j:j, am:evAreas(ev, j), ov:evOverall(ev, j)}; })
    .filter(function(r){ return r.ov != null; }).sort(function(a,b){ return b.ov - a.ov; });
  var h = '<div class="subbar"><div class="inner"><button type="button" data-ev="volverHome">‹ Volver</button><span class="ttl">' + esc(t.n) + ' · Tabla del equipo</span></div></div><main class="inner ev">';
  if(!rows.length) return h + '<div class="empty"><strong>Aún no hay nada que comparar</strong>Cuando evalúes a los jugadores, aquí verás la tabla del equipo con la media de cada área.</div></main>';
  h += '<div class="scroll evt"><table><thead><tr><th scope="col">Jugador</th>' + EV_AREAS.map(function(a){ return '<th scope="col"><abbr title="' + esc(a.nombre) + '" style="text-decoration:none">' + esc(a.nombre.slice(0,3)) + '.</abbr></th>'; }).join('') + '<th scope="col">Media</th></tr></thead><tbody>';
  rows.forEach(function(r){ h += '<tr><td><small>' + esc(r.j.d || '') + '</small>' + esc(r.j.n) + '</td>' + r.am.map(function(v){ return '<td>' + evFmt(v) + '</td>'; }).join('') + '<td>' + evFmt(r.ov) + '</td></tr>'; });
  h += '</tbody><tfoot><tr><td>Media del equipo</td>' + EV_AREAS.map(function(_,i){ return '<td>' + evFmt(evMean(rows.map(function(r){ return r.am[i]; }))) + '</td>'; }).join('') + '<td>' + evFmt(evMean(rows.map(function(r){ return r.ov; }))) + '</td></tr></tfoot></table></div>';
  return h + '<p class="note">Se usa la última evaluación de cada jugador, ordenados de mayor a menor media.</p></main>';
}

/* Pegar la plantilla de una vez */
function evParseLista(txt){
  var out = [];
  String(txt || '').split(/\r?\n/).forEach(function(l){
    l = l.replace(/^\s*[-•*·]\s*/, '').trim(); if(!l) return; if(/^=|====|plantillas para pegar|copia el bloque/i.test(l) || l.length > 70) return;
    var pt = /\b(portero|portera|guardameta|POR)\b|\((P|POR)\)/i.test(l);
    l = l.replace(/[,;(\-–]*\s*\b(portero|portera|guardameta)\b\s*\)?/ig, ' ').replace(/\((P|POR)\)/ig, ' ');
    var m = l.match(/^\s*(\d{1,2})\s*[.)\-–:\t ]\s*(.+)$/), d = '', n = l;
    if(m){ d = m[1]; n = m[2]; }
    else { var m2 = l.match(/^(.+?)[\t ,;]+(\d{1,2})\s*$/); if(m2){ n = m2[1]; d = m2[2]; } }
    n = n.replace(/[\t,;]+/g, ' ').replace(/\s+/g, ' ').trim();
    if(n.length < 2 || /^(dorsal|nombre|jugador)/i.test(n)) return;
    out.push({n:n, d:d, pt:pt});
  });
  return out;
}
function evNorm(s){ return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim(); }
function pasteHtml(t){
  if(S.readOnly) return '';
  return '<details class="paste" style="margin-top:12px"' + keepD('pp-' + t.id) + '><summary class="btn ghost small" style="display:inline-flex">Pegar la lista completa</summary>' +
    '<div class="field" style="margin-top:10px"><label for="pl-' + t.id + '">Un jugador por línea: dorsal y nombre. Si es portero, añade «portero» al final.</label><textarea id="pl-' + t.id + '" rows="8" placeholder="1 Nombre Apellido Apellido portero&#10;2 Nombre Apellido Apellido&#10;Nombre sin dorsal"></textarea></div>' +
    '<p class="note">Los que ya estén en la plantilla (mismo nombre) se actualizan; los nuevos se añaden. No se quita a nadie.</p>' +
    '<button type="button" class="btn small" data-ev="pegar" data-t="' + t.id + '">Añadir a la plantilla</button></details>';
}

app.addEventListener('click', async function(ev){
  var b = ev.target.closest('[data-ev]'); if(!b) return;
  var k = b.dataset.ev, v = S.view;
  if(k === 'ver'){ go({name:'evjug', t:b.dataset.t, j:b.dataset.j}); }
  else if(k === 'tabla'){ go({name:'evtabla', t:b.dataset.t}); }
  else if(k === 'volver' || k === 'volverHome'){ go({name:'home'}); }
  else if(k === 'pick'){ v.evId = b.dataset.id; stay(); }
  else if(k === 'nueva' || k === 'editar'){
    var base, d;
    if(k === 'editar'){ base = S.evals[b.dataset.id]; d = JSON.parse(JSON.stringify(base)); delete d.copia; }
    else {
      base = evalsOf(v.t, v.j)[0];
      d = {id:'ev-' + uid(), t:v.t, j:v.j, fecha:today(), notas:base ? JSON.parse(JSON.stringify(base.notas || {})) : {}, fortalezas:'', mejorar:'', objetivo:'', creado:Date.now(), prefill:!!base};
    }
    S.evBack = {t:v.t, j:v.j}; go({name:'evaluar', d:d});
  }
  else if(k === 'cancelar'){ go({name:'evjug', t:S.evBack.t, j:S.evBack.j}); }
  else if(k === 'nota'){ v.d.notas[b.dataset.asp] = +b.dataset.n; evPaintRow(b.dataset.asp); }
  else if(k === 'na'){ var a = b.dataset.asp; if(v.d.notas[a] === 'na') delete v.d.notas[a]; else v.d.notas[a] = 'na'; evPaintRow(a); }
  else if(k === 'guardar'){
    var e = Object.assign({}, v.d); delete e.prefill;
    if(!e.fecha){ toast('Pon la fecha de la evaluación.'); return; }
    e.autor = e.autor || ME.uid || ''; e.autorN = e.autorN || (ME.owner ? 'Coordinación' : ((typeof CUENTA !== 'undefined' && CUENTA && CUENTA.nombre) || S.names[ME.uid] || ''));
    S.evBusy = true; stay();
    try{ await evSave(e); S.evBusy = false; toast('Evaluación guardada'); go({name:'evjug', t:e.t, j:e.j, evId:e.id}); }
    catch(err){ S.evBusy = false; stay(); toast(err && err.code === 'invalid_argument' ? 'Tu acceso es de solo lectura: no se ha guardado.' : 'No se ha podido guardar. Comprueba la conexión.'); }
  }
  else if(k === 'borrar'){
    var id = b.dataset.id;
    if(S.evConfirm !== id){ S.evConfirm = id; stay(); return; }
    S.evConfirm = null;
    try{ await evDelete(id); if(v.evId === id) v.evId = null; stay(); toast('Evaluación eliminada'); }catch(err){ toast('No se ha podido eliminar.'); }
  }
  else if(k === 'pegar'){
    var tid = b.dataset.t, ta = document.getElementById('pl-' + tid), lista = evParseLista(ta && ta.value);
    if(!lista.length){ toast('No he encontrado jugadores en el texto.'); return; }
    var nuevos = 0, cambiados = 0;
    editRoster(tid, function(l){
      lista.forEach(function(x){
        var o = l.filter(function(j){ return evNorm(j.n) === evNorm(x.n); })[0];
        if(o){ if(x.d && o.d !== x.d){ o.d = x.d; cambiados++; } if(x.pt && !o.pt){ o.pt = true; cambiados++; } }
        else { l.push({id:'j-' + tid + '-' + uid(), n:x.n, d:x.d, pt:x.pt}); nuevos++; }
      });
      return l;
    });
    S.keepD = S.keepD || {}; S.keepD['pp-' + tid] = false; S.keepD['pl-' + tid] = true;
    stay(); await saveRoster();
    toast((nuevos === 1 ? '1 jugador añadido' : nuevos + ' jugadores añadidos') + (cambiados ? ' y ' + (cambiados === 1 ? '1 dato actualizado' : cambiados + ' datos actualizados') : ''));
  }
});
app.addEventListener('input', function(ev){
  var t = ev.target; if(!t.dataset || !t.dataset.evf || S.view.name !== 'evaluar') return;
  S.view.d[t.dataset.evf] = t.value;
});
function keepD(k){ S.keepD = S.keepD || {}; return ' data-keep="' + k + '"' + (S.keepD[k] ? ' open' : ''); }
app.addEventListener('toggle', function(ev){
  var t = ev.target; if(t.dataset && t.dataset.keep){ S.keepD = S.keepD || {}; S.keepD[t.dataset.keep] = t.open; }
}, true);

