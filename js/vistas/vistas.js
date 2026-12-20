'use strict';

/* ================= VISTAS ================= */
function band(){
  return '<header class="band"><div class="inner">'+(SB ? '<img src="favicon.svg" alt="" width="44" height="44" style="border-radius:11px;flex:none">' : '')+'<h1 style="margin-right:auto">'+(SB ? 'Metodix' : 'Sesiones Cimadevilla')+'<small>Borradores, revisión y valoración</small></h1><span class="club">'+(SB && CUENTA && CUENTA.escudo ? '<img src="'+CUENTA.escudo+'" alt="" style="width:34px;height:34px;object-fit:contain;vertical-align:middle;margin-right:8px">' : '')+esc(S.clubName || 'Cimadevilla CF')+' · 26/27'+(SB ? ' <button type="button" class="um-av" data-um="abrir" aria-label="Mi cuenta" title="Mi cuenta" style="margin-left:10px">'+esc(iniciales(CUENTA && CUENTA.nombre))+'</button>' : '')+'</span></div></header>' +
    '<nav class="roles" aria-label="Quién eres"><div class="inner"><div class="chips" role="group">' +
    (SB && CUENTA && CUENTA.admin ? '<button type="button" class="chip coord" data-act="role" data-r="admin" aria-pressed="'+(S.role === 'admin')+'">Metodix</button>' : '') +
    (ME.owner ? '<button type="button" class="chip coord" data-act="role" data-r="coord" aria-pressed="'+(S.role === 'coord')+'">Coordinación</button>' : '') +
    myTeams().map(function(t){ return '<button type="button" class="chip" data-act="role" data-r="'+t.id+'" aria-pressed="'+(S.role === t.id)+'">'+esc(t.n)+'</button>'; }).join('') +
    '</div></div></nav>';
}
function weekNav(){
  var end = addDays(S.week, 6);
  return '<div class="weeknav"><button type="button" class="btn ghost small" data-act="wk" data-d="-7" aria-label="Semana anterior">‹ Anterior</button><b>Semana del '+fdate(S.week,'short')+' al '+fdate(end,'short')+'</b><button type="button" class="btn ghost small" data-act="wk" data-d="7" aria-label="Semana siguiente">Siguiente ›</button></div>';
}
function vHome(){
  var h = band() + '<main class="inner">';
  if(!ME.owner && !myTeams().length) return h + vAcceso() + '</main>';
  if(!S.role){
    h += ME.owner ? '<div class="empty"><strong>¿Qué quieres ver?</strong>Elige arriba un equipo, o Coordinación para ver todos los equipos y dar acceso a los entrenadores.</div>'
      : '<div class="empty"><strong>Elige tu equipo</strong>Pulsa arriba en tu equipo para ver los borradores de tus sesiones.</div>';
    h += '<p class="note">Esta plataforma es privada del club. Lee de gestionaclub solo lo necesario y no escribe nada en ella.</p>';
    return h + '</main>';
  }
  if(S.role === 'admin') return h + vAdmin() + '</main>';
  if(S.role === 'coord') return h + vCoord() + '</main>';
  var t = team(S.role);
  h += weekNav();
  var days = teamDays(t), list = weekDates(t.id, S.week);
  if(sinPlan()){
    h += '<div class="section-h"><h2>'+esc(t.n)+'</h2><span>'+ETAPAS[t.e]+'</span></div>';
    var dias = daysOn(t, S.week), fs = [];
    for(var i = 0; i < 7; i++){ var f0 = addDays(S.week, i); if(dias.indexOf(pdate(f0).getDay()) >= 0) fs.push(f0); }
    if(fs.length) h += '<ul class="list">' + fs.map(function(f){
      return '<li><div class="item" style="cursor:default"><span class="date">'+fdate(f,'day')+'<small>'+fdate(f,'mon')+'</small></span><span><span class="iname">'+esc(DOW[pdate(f).getDay()])+' · Entrenamiento</span><span class="isub">'+esc([t.hora ? 'De '+t.hora.replace('-',' a ') : '', t.lugar].filter(Boolean).join(' · ') || 'Sin planificación de sesiones')+'</span></span><span></span></div></li>';
    }).join('') + '</ul>';
    else h += '<div class="empty"><strong>Faltan los días de entrenamiento</strong>Coordinación puede añadirlos en «Días de entrenamiento».</div>';
    h += vPartidosEquipo(t) + rosterHtml(t) + evCard(t) + vPartidosAcceso(t) + vPropTeam(t);
    return h + '</main>';
  }
  if(!days.length && !list.length){
    h += '<div class="empty"><strong>Faltan los días de entrenamiento</strong>Este equipo todavía no tiene días configurados. Coordinación puede añadirlos, o crea una sesión para un día concreto.</div>';
  }
  h += '<div class="section-h"><h2>'+esc(t.n)+'</h2><span>'+ETAPAS[t.e]+'</span></div>'+(t.hora || t.lugar ? '<p class="note" style="margin:-4px 0 10px">'+esc([t.hora ? 'De '+t.hora.replace('-',' a ') : '', t.lugar].filter(Boolean).join(' · '))+'</p>' : '');
  if(list.length){
    h += '<ul class="list">' + list.map(function(f){
      var s = sessionFor(t.id, f), m = MESOS.find(function(x){ return x.id === s.meso; });
      return '<li><button type="button" class="item" data-act="open" data-t="'+t.id+'" data-f="'+f+'"><span class="date">'+fdate(f,'day')+'<small>'+fdate(f,'mon')+'</small></span>' +
        '<span><span class="iname">'+esc(DOW[pdate(f).getDay()])+' · '+esc(TIPOS[s.tipo||'media'])+' · '+esc(PR[s.pr])+'</span><span class="isub">Mesociclo '+esc(s.meso)+(s.paron ? ' (parón: se mantiene el último principio)' : '')+' · '+s.tareas.length+' ejercicios · '+s.tareas.reduce(function(a,x){ return a + (+x.dur||0); },0)+' min</span><span class="tags">'+statusPills(s)+'</span></span><span aria-hidden="true">›</span></button></li>';
    }).join('') + '</ul>';
  }
  h += vPartidosEquipo(t);
  h += rosterHtml(t);
  h += evCard(t);
  h += vPartidosAcceso(t);
  h += vPropTeam(t);
  if(!S.readOnly) h += '<div class="card" style="margin-top:14px"><div class="row"><div class="field" style="flex:1;min-width:180px"><label for="nd">Sesión para otro día</label><input id="nd" type="date" value="'+esc(addDays(S.week, 0))+'"></div><button type="button" class="btn ghost" data-act="newDay" data-t="'+t.id+'" style="align-self:end">Crear borrador</button></div></div>';
  return h + '</main>';
}
function slotName(sl){ return SLOTS[sl] || SLOTS_OLD[sl] || 'Ejercicio'; }
function vSession(){
  var s = S.view.s; if(!s) return vHome();
  var t = team(s.equipo), editable = !S.readOnly;
  var h = '<div class="subbar"><div class="inner"><button type="button" data-act="home">‹ Volver</button><span class="ttl">'+esc(t.n)+' · '+fdate(s.fecha,'short')+'</span></div></div><main class="inner">';
  h += '<div class="shead"><h2>'+esc(fdate(s.fecha))+'</h2><p class="note" style="margin:0">'+esc(t.n)+(t.hora ? ' · '+esc(t.hora.replace('-',' a ')) : '')+(t.lugar ? ' · '+esc(t.lugar) : '')+' · Mesociclo '+esc(s.meso)+' · '+esc(PR[s.pr])+(s.prTarea && s.prTarea !== s.pr ? ' (tarea principal: '+esc(PR[s.prTarea])+')' : '')+' · '+s.tareas.reduce(function(a,x){ return a + (+x.dur||0); },0)+' minutos</p><div class="tags">'+statusPills(s)+'</div></div>';
  h += '<div class="card" style="margin-top:12px;display:grid;gap:10px"><div><b style="font:600 14px/1 var(--display);text-transform:uppercase;letter-spacing:.05em;color:var(--muted)">Tipo de sesión</b><div class="chips" style="padding:8px 0 0" role="group" aria-label="Tipo de sesión">'+Object.keys(TIPOS).map(function(k){ return '<button type="button" class="chip" data-act="tipo" data-v="'+k+'" aria-pressed="'+((s.tipo||'media') === k)+'"'+(s.estado === 'confirmada' || !editable ? ' disabled' : '')+'>'+TIPOS[k]+'</button>'; }).join('')+'</div><p class="note" style="margin:6px 0 0">'+esc(TIPO_TXT[s.tipo||'media'])+'</p></div>'+((s.objs||[]).length ? '<div><b style="font:600 14px/1 var(--display);text-transform:uppercase;letter-spacing:.05em;color:var(--muted)">Objetivos de la sesión</b><ol style="margin:6px 0 0;padding-left:20px">'+s.objs.map(function(o){ return '<li>'+esc(o)+'</li>'; }).join('')+'</ol></div>' : '')+'</div>';
  h += asisHtml(s, editable);
  if(s.estado !== 'confirmada') h += '<p class="banner">Este es el borrador propuesto para tu sesión. Revisa cada ejercicio: acéptalo, cámbialo por otro del banco, edítalo o quítalo. Cuando lo tengas, confirma la sesión antes del entrenamiento.</p>';
  else h += '<p class="banner">Sesión confirmada. Descarga la chuleta en PDF con el botón de abajo para llevarla al campo.'+(s.fecha <= today() ? ' Después del entrenamiento, valora cada ejercicio de 1 a 5.' : '')+'</p>';
  h += '<div class="tasks">' + s.tareas.map(function(x, i){ return taskCard(s, x, i, editable); }).join('') + '</div>';
  h += '<div class="card" style="margin-top:14px"><div class="field" style="margin:0"><label for="obs">Observaciones de la sesión</label><textarea id="obs" data-obs="1" rows="3" placeholder="Notas del entrenador: qué ha funcionado, qué cambiar, incidencias…"'+(editable ? '' : ' disabled')+'>'+esc(s.obs || '')+'</textarea><p class="note" style="margin:4px 0 0">Se guardan al salir del cuadro y salen en la chuleta en PDF, donde también se pueden escribir.</p></div></div>';
  if(editable) h += '<div class="row" style="margin-top:14px"><button type="button" class="btn ghost" data-act="addTask">Añadir ejercicio del banco</button></div>';
  if(S.view.adding) h += '<div class="card" style="margin-top:12px"><div class="field"><label for="addslot">Parte de la sesión</label><select id="addslot">'+Object.keys(SLOTS).map(function(k){ return '<option value="'+k+'"'+(S.view.addSlot === k ? ' selected' : '')+'>'+SLOTS[k]+'</option>'; }).join('')+'</select></div><div class="alts" style="padding:12px 0 0">'+altList(s, S.view.addSlot || 'p1', null, 'pickAdd')+'</div></div>';
  h += '</main>';
  if(editable){
    var pend = s.tareas.filter(function(x){ return x.dec === 'pend'; }).length;
    h += '<div class="footbar"><div class="inner">';
    if(s.estado !== 'confirmada'){
      h += '<span class="st">'+(pend ? pend + ' ejercicio'+(pend === 1 ? '' : 's')+' sin decidir' : 'Todos los ejercicios decididos')+'</span>';
      if(pend) h += '<button type="button" class="btn ghost" data-act="acceptAll">Aceptar todos</button>';
      h += '<button type="button" class="btn navy" data-act="confirm"'+(pend || !s.tareas.length ? ' disabled' : '')+'>Confirmar sesión</button>';
    } else {
      h += '<span class="st">Confirmada '+(s.confirmado ? 'el '+fdate(ymd(new Date(s.confirmado)),'short') : '')+'. Puedes seguir ajustándola.</span>';
      h += '<button type="button" class="btn navy" data-act="pdf">Chuleta en PDF</button>';
    }
    h += '</div></div>';
  }
  return h;
}
function taskCard(s, x, i, editable){
  var b = BYID[x.bid], st = x.dec === 'ok' ? 'ok' : x.dec === 'mod' ? 'mod' : '';
  var lbl = x.dec === 'ok' ? '<span class="pill ok">Aceptado</span>' : x.dec === 'mod' ? '<span class="pill gold">Modificado</span>' : '<span class="pill">Por decidir</span>';
  var same = s.tareas.filter(function(y){ return y.slot === x.slot; }), npri = (x.slot === 'p1' && same.length > 1) ? same.indexOf(x) + 1 : 0;
  var h = '<article class="task '+st+'" id="t-'+x.k+'"><div class="thead"><span class="tnum">'+(i+1)+'</span><span style="flex:1;min-width:0"><span class="tslot">'+esc(slotName(x.slot))+(npri ? ' · ejercicio '+npri : '')+(x.prin ? ' · '+esc(PR[x.prin]) : '')+' · '+esc(x.dur)+' min</span><span class="tname" style="display:block">'+esc(x.nombre)+'</span></span>'+lbl+'</div>';
  if(S.view.edit === x.k){
    h += '<div class="tbody">'+(b ? pic(b) : '')+'<div class="edit">' +
      '<div class="field"><label for="e-n">Nombre</label><input id="e-n" value="'+esc(x.nombre)+'"></div>' +
      '<div class="field"><label for="e-d">Duración (minutos)</label><input id="e-d" type="number" inputmode="numeric" min="1" max="60" value="'+esc(x.dur)+'"></div>' +
      '<div class="field"><label for="e-o">Objetivo</label><textarea id="e-o">'+esc(x.obj)+'</textarea></div>' +
      '<div class="field"><label for="e-s">Espacio</label><input id="e-s" value="'+esc(espDe(x))+'"></div>' +
      '<div class="field"><label for="e-g">Desarrollo</label><textarea id="e-g" rows="5">'+esc(x.org)+'</textarea></div>' +
      '<div class="field"><label for="e-c">Consignas</label><textarea id="e-c">'+esc(x.cons)+'</textarea></div>' +
      '<div class="field"><label for="e-k">Tiempo (series, tiempo y pausa)</label><input id="e-k" value="'+esc(x.carga||'')+'"></div>' +
      '<div class="field"><label for="e-p">Progresión (una línea por serie)</label><textarea id="e-p" rows="3">'+esc((progresion(x, s) || []).map(function(t){ return t.txt; }).join('\n'))+'</textarea></div>' +
      '<div class="row"><button type="button" class="btn" data-act="saveEdit" data-k="'+x.k+'">Guardar cambios</button><button type="button" class="btn ghost" data-act="cancelEdit">Cancelar</button></div></div></div>';
  } else {
    h += '<div class="tbody">'+(b ? pic(b) : '<div class="diag"><p class="note" style="color:#fff">Ejercicio sin diagrama.</p></div>') +
      '<div class="tdesc"><p><b>Objetivo</b>'+esc(x.obj)+'</p>'+(x.carga ? '<p><b>Tiempo</b>'+esc(x.carga)+'</p>' : '')+(espDe(x) ? '<p><b>Espacio</b>'+esc(espDe(x))+'</p>' : '')+jugHtml(s, x, editable)+'<p><b>Desarrollo</b>'+lineas(x.org)+'</p>'+(repasoF11(s, x) ? '<p><b>Repaso del partido</b>Mientras hacen los ejercicios, el entrenador repasa dos o tres situaciones del partido con preguntas al grupo; al terminar, cada jugador dice su esfuerzo de 0 a 10.</p>' : '')+'<p><b>Consignas</b>'+esc(x.cons)+'</p>'+progHtml(x, s)+(BYID[x.bid] ? '<p class="note" style="margin:0">Modalidad: '+MODS[BYID[x.bid].mod]+'</p>' : '')+(x.src && !/MetodoFutbol|Drive|dosier/i.test(x.src) ? '<p class="note" style="margin:0">Origen: '+esc(x.src)+'</p>' : '')+fichaHtml(x)+'</div></div>';
    if(editable){
      h += '<div class="tactions">' + (x.dec !== 'ok' ? '<button type="button" class="btn small" data-act="accept" data-k="'+x.k+'">Aceptar</button>' : '') +
        '<button type="button" class="btn ghost small" data-act="swap" data-k="'+x.k+'">'+(S.view.swap === x.k ? 'Cerrar alternativas' : 'Cambiar ejercicio')+'</button>' +
        ((['per', 'ren'].indexOf((team(s.equipo) || {}).e) >= 0) && (x.slot === 'act' || x.slot === 'cal') ? '<button type="button" class="btn ghost small" data-act="f11" data-v="adult" data-k="'+x.k+'">Opciones FIFA 11+</button><button type="button" class="btn ghost small" data-act="f11" data-v="kids" data-k="'+x.k+'">Opciones FIFA 11+ Kids</button>' : '') +
        '<button type="button" class="btn ghost small" data-act="edit" data-k="'+x.k+'">Editar</button>' +
        '<button type="button" class="btn danger small" data-act="remove" data-k="'+x.k+'">Quitar</button></div>';
      if(S.view.swap === x.k) h += '<div class="alts">'+altList(s, x.slot, x.bid, 'pickSwap', x.k)+'</div>';
    }
  }
  if(s.estado === 'confirmada' && s.fecha <= today()){
    var vv = x.val || 0;
    h += '<div class="val"><b style="font:600 15px/1.2 var(--display)">¿Cómo ha ido el ejercicio?</b><div class="vbtns" role="group" aria-label="Valoración de 1 a 5">';
    for(var n = 1; n <= 5; n++) h += '<button type="button" class="vbtn'+(n <= 2 ? ' lo' : '')+'" data-act="val" data-k="'+x.k+'" data-v="'+n+'" aria-pressed="'+(vv === n)+'" '+(editable ? '' : 'disabled')+'>'+n+'</button>';
    h += '</div><p class="note" style="margin:0">1 no ha funcionado · 2 poco · 3 correcto · 4 bien · 5 muy bien, para repetir</p>' +
      '<div class="field"><label for="v-'+x.k+'">Qué ha funcionado y qué cambiarías</label><textarea id="v-'+x.k+'" data-vobs="'+x.k+'" '+(editable ? '' : 'disabled')+'>'+esc(x.valObs||'')+'</textarea></div></div>';
  }
  return h + '</article>';
}
function fichaHtml(x){
  var f = x.fic || (BYID[x.bid] ? ficha(BYID[x.bid]) : null); if(!f) return '';
  return '<div><b>Ficha</b><div class="tags" style="margin-top:4px"><span class="pill">Complejidad '+esc(f.cx)+'</span><span class="pill">'+esc(f.es)+'</span><span class="pill">Dinámica '+esc(f.di)+'</span><span class="pill">'+esc(f.si)+'</span><span class="pill">'+esc(f.co)+'</span><span class="pill gold">'+esc(f.en)+'</span></div></div>';
}
function altList(s, slot, current, act, k){
  var t = team(s.equipo);
  if(S.view.f11 && act === 'pickSwap'){
    var kidsW = S.view.f11 === 'kids', fl = BANK.filter(function(b){ return b.s === slot && b.id !== current && /FIFA 11\+/.test(b.src || '') && (/Kids/.test(b.src) === kidsW); });
    return '<p class="note">'+(kidsW ? 'Ejercicios del FIFA 11+ Kids' : 'Ejercicios del FIFA 11+')+' para esta parte de la sesión:</p>' + (fl.map(function(b){ return '<button type="button" class="alt" data-act="pickSwap" data-b="'+b.id+'" data-k="'+k+'">'+pic(b, true)+'<b>'+esc(b.n)+'</b><small>'+esc(b.src)+'</small></button>'; }).join('') || '<p class="note">No hay ejercicios de este programa para esta parte.</p>');
  }
  var list = (slot === 'p1' ? BANK.filter(function(b){ return (b.s === 'pri' || b.s === 'rue') && !tiro(b); })
    : slot === 'p2' ? BANK.filter(function(b){ return (b.s === 'pri' || b.s === 'act') && tiro(b); })
    : BANK.filter(function(b){ return b.s === slot && slotOk(slot, b); })).filter(function(b){ return b.id !== current && (!t.mod || b.mod === 'ambos' || b.mod === t.mod); });
  list.sort(function(a, b){
    var want = S.view.swapPr || s.prTarea;
    var sa = (a.e.indexOf(t.e) >= 0 ? 0 : 4) + (prOk(a, want) ? 0 : 1) + (t.mod === 'sala' && a.mod !== 'sala' ? 2 : 0);
    var sb = (b.e.indexOf(t.e) >= 0 ? 0 : 4) + (prOk(b, want) ? 0 : 1) + (t.mod === 'sala' && b.mod !== 'sala' ? 2 : 0);
    return sa - sb;
  });
  return list.map(function(b){
    return '<button type="button" class="alt" data-act="'+act+'" data-b="'+b.id+'"'+(k ? ' data-k="'+k+'"' : '')+'>'+pic(b, true)+'<b>'+esc(b.n)+'</b><small>'+MODS[b.mod]+' · '+b.e.map(function(e){ return ETAPAS[e]; }).join(', ')+(b.pr ? ' · '+esc(PR[b.pr]) : '')+'</small></button>';
  }).join('') || '<p class="note">No hay más ejercicios de este tipo en el banco.</p>';
}
function vAcceso(){
  var h = '<div class="section-h"><h2>Acceso a tu equipo</h2></div>';
  if(!ME.uid) return h + '<div class="empty"><strong>Inicia sesión</strong>Para usar la plataforma tienes que entrar con tu cuenta de Claude.</div>';
  if(ME.solMine && ME.solMine.equipo){
    var tt = team(ME.solMine.equipo);
    return h + '<div class="empty"><strong>Solicitud enviada</strong>Has pedido acceso a ' + esc(tt ? tt.n : ME.solMine.equipo) + '. En cuanto coordinación la apruebe, verás aquí las sesiones de tu equipo.</div><div class="row" style="justify-content:center;margin-top:10px"><button type="button" class="btn ghost small" data-act="solDel">Cancelar la solicitud</button></div>';
  }
  return h + '<div class="card"><p>Todavía no tienes ningún equipo asignado. Elige el tuyo y coordinación te dará acceso. Solo podrás ver y editar las sesiones de ese equipo.</p>'
    + '<div class="row" style="margin-top:10px;align-items:end"><div class="field" style="flex:1;min-width:200px"><label for="solEq">Tu equipo</label><select id="solEq">' + TEAMS.map(function(t){ return '<option value="' + t.id + '">' + esc(t.n) + '</option>'; }).join('') + '</select></div><button type="button" class="btn" data-act="solSend">Pedir acceso</button></div></div>';
}
function vAccesos(){
  var h = '<div class="section-h"><h2>Entrenadores y accesos</h2><span>Cada entrenador solo ve y edita su equipo</span></div>';
  var sol = Object.keys(S.sol).filter(function(u){ return S.sol[u] && S.sol[u].equipo; });
  if(sol.length){
    h += '<div class="card" style="display:grid;gap:10px;border-color:var(--gold)"><b style="font:700 19px/1.1 var(--display)">Solicitudes pendientes</b>' + sol.map(function(u){
      var tt = team(S.sol[u].equipo);
      return '<div class="row" style="justify-content:space-between"><span><b>' + esc(who(u)) + '</b> pide acceso a <b>' + esc(tt ? tt.n : S.sol[u].equipo) + '</b></span><span class="row"><button type="button" class="btn small" data-act="solOk" data-u="' + esc(u) + '">Aprobar</button><button type="button" class="btn danger small" data-act="solNo" data-u="' + esc(u) + '">Rechazar</button></span></div>';
    }).join('') + '</div>';
  }
  h += vAltas();
  h += vBajasCoord();
  var us = Object.keys(S.asig);
  h += '<div class="card" style="display:grid;gap:12px;margin-top:10px">' + (us.length ? us.map(function(u){
    var ts = S.asig[u] || [];
    return '<div><div class="row" style="justify-content:space-between"><b style="font:600 18px/1.1 var(--display)">' + esc(who(u)) + '</b>' + '<span class="row">' + (ts.length ? '' : '<span class="pill bad">Sin acceso</span>') + (SB && u !== ME.uid ? '<button type="button" class="btn small danger" data-bj="abrir" data-u="' + esc(u) + '">Dar de baja</button>' : '') + '</span>' + '</div><div class="days" style="margin-top:6px">' + TEAMS.map(function(t){ return '<label><input type="checkbox" data-act="asigT" data-u="' + esc(u) + '" data-t="' + t.id + '"' + (ts.indexOf(t.id) >= 0 ? ' checked' : '') + '> ' + esc(t.n) + '</label>'; }).join('') + '</div></div>';
  }).join('') : '<p class="note" style="margin:0">Todavía no hay entrenadores. '+(SB ? 'Dales de alta arriba con su correo, o pásales el código del club para que se registren ellos.' : 'Comparte la plataforma con ellos: al entrar, cada uno elige su equipo y te llega aquí la solicitud.')+'</p>') + '</div>';
  return h;
}
async function saveAsig(){ try{ await S.db.doc('config/asignaciones').set({entrenadores:JSON.parse(JSON.stringify(S.asig)), t:Date.now()}); }catch(e){ toast('No se han podido guardar los accesos.'); } }
async function darEquipo(u, tid){
  var ts = (S.asig[u] || []).slice(); if(ts.indexOf(tid) < 0) ts.push(tid); S.asig[u] = ts; await saveAsig();
  try{
    var pl = plantilla(tid); if(pl.length) await S.db.doc('cuentas/' + u + '/plantillas/' + tid).set({l:JSON.parse(JSON.stringify(pl)), t:Date.now()});
    var ids = Object.keys(S.sessions).filter(function(id){ return S.sessions[id].equipo === tid; });
    for(var i = 0; i < ids.length; i++) await S.db.collection(sesCol(u)).doc(ids[i]).set(clean(S.sessions[ids[i]]));
  }catch(e){ toast('El acceso está dado, pero no se han podido copiar todas las sesiones.'); }
}
var PLAN_ED = null;
function vMesos(){
  var lista = PLAN_ED || MESOS, ed = !!PLAN_ED, opt = function(v, vacio){ return (vacio ? '<option value="">—</option>' : '') + Object.keys(PR).map(function(k){ return '<option value="' + k + '"' + (v === k ? ' selected' : '') + '>' + esc(PR[k]) + '</option>'; }).join(''); };
  var h = '<div class="section-h"><h2>Planificación de la metodología</h2><span>Mesociclos del club</span></div>';
  if(!ed){
    if(!lista.length) return h + '<div class="empty"><strong>Todavía no hay planificación</strong>Mientras no la diseñes, los equipos solo muestran su categoría, partidos y plantilla, sin sesiones automáticas.<div class="row" style="justify-content:center;margin-top:10px"><button type="button" class="btn" data-pl="nueva">Diseñar la planificación</button>' + (S.mesosGen.length ? '<button type="button" class="btn ghost" data-pl="modelo">Partir del modelo de Metodix</button>' : '') + '</div></div>';
    var hoy = today();
    return h + '<div class="scroll"><table><thead><tr><th>Mesociclo</th><th>Fechas</th><th>Principio principal</th><th>Secundario</th><th>Contenido</th></tr></thead><tbody>' + lista.map(function(m){
      var ya = hoy >= m.ini && hoy <= m.fin;
      return '<tr' + (ya ? ' style="background:#F6EDCC"' : '') + '><td><b>' + esc(m.id) + '</b>' + (ya ? ' <span class="pill gold">Ahora</span>' : '') + '</td><td>' + esc(fdate(m.ini, 'short')) + ' – ' + esc(fdate(m.fin, 'short')) + '</td><td>' + esc(PR[m.p] || '') + '</td><td>' + esc(m.sp ? PR[m.sp] || '' : '–') + '</td><td>' + esc(m.s || '') + '</td></tr>';
    }).join('') + '</tbody></table></div>' + (S.readOnly ? '' : '<button type="button" class="btn ghost" data-pl="editar" style="margin-top:10px">Editar la planificación</button>');
  }
  h += '<div class="card" style="display:grid;gap:10px">' + lista.map(function(m, i){
    return '<div class="pl-fila" data-i="' + i + '" style="display:grid;grid-template-columns:90px 1fr 1fr;gap:8px;padding-bottom:10px;border-bottom:1px dashed var(--line)">' +
      '<div class="field"><label>Nombre</label><input class="pl-id" value="' + esc(m.id || '') + '"></div>' +
      '<div class="field"><label>Inicio</label><input type="date" class="pl-ini" value="' + esc(m.ini || '') + '"></div>' +
      '<div class="field"><label>Fin</label><input type="date" class="pl-fin" value="' + esc(m.fin || '') + '"></div>' +
      '<div class="field" style="grid-column:1/3"><label>Principio principal</label><select class="pl-p">' + opt(m.p) + '</select></div>' +
      '<div class="field"><label>Secundario</label><select class="pl-sp">' + opt(m.sp, true) + '</select></div>' +
      '<div class="field" style="grid-column:1/3"><label>Contenido</label><input class="pl-s" value="' + esc(m.s || '') + '" placeholder="Qué se trabaja en este mesociclo"></div>' +
      '<div style="align-self:end"><button type="button" class="btn danger small" data-pl="quitar" data-i="' + i + '">Quitar</button></div></div>';
  }).join('') + '<div class="row"><button type="button" class="btn ghost" data-pl="anadir">Añadir mesociclo</button></div></div>' +
    '<div class="row" style="margin-top:10px"><button type="button" class="btn" data-pl="guardar">Guardar planificación</button><button type="button" class="btn ghost" data-pl="cancelar">Cancelar</button></div>';
  return h;
}
function leePlan(){
  return [].map.call(document.querySelectorAll('.pl-fila'), function(r){
    var g = function(c){ return r.querySelector(c).value.trim(); };
    return {id: g('.pl-id'), ini: g('.pl-ini'), fin: g('.pl-fin'), p: g('.pl-p'), sp: g('.pl-sp') || null, s: g('.pl-s')};
  });
}
document.addEventListener('click', async function(e){
  var b = e.target.closest('[data-pl]'); if(!b) return;
  var a = b.dataset.pl;
  if(a === 'nueva'){ PLAN_ED = [{id: '1', ini: S.week, fin: addDays(S.week, 34), p: 'pm', sp: null, s: ''}]; return stay(); }
  if(a === 'modelo'){ PLAN_ED = JSON.parse(JSON.stringify(S.mesosGen)); return stay(); }
  if(a === 'editar'){ PLAN_ED = JSON.parse(JSON.stringify(MESOS)); return stay(); }
  if(a === 'cancelar'){ PLAN_ED = null; return stay(); }
  if(a === 'anadir'){ PLAN_ED = leePlan(); var u = PLAN_ED[PLAN_ED.length - 1], ini = u && u.fin ? addDays(u.fin, 1) : S.week; PLAN_ED.push({id: String(PLAN_ED.length + 1), ini: ini, fin: addDays(ini, 34), p: 'pm', sp: null, s: ''}); return stay(); }
  if(a === 'quitar'){ PLAN_ED = leePlan(); PLAN_ED.splice(+b.dataset.i, 1); return stay(); }
  if(a === 'guardar'){
    var l = leePlan();
    for(var i = 0; i < l.length; i++){ if(!l[i].id || !l[i].ini || !l[i].fin || l[i].fin < l[i].ini){ toast('Revisa el mesociclo ' + (i + 1) + ': falta el nombre o las fechas no cuadran.'); return; } }
    l.sort(function(x, y){ return x.ini.localeCompare(y.ini); });
    b.disabled = true;
    try{
      await S.db.doc('config/club').set(Object.assign({}, S.cfgClub || {}, {mesos: l}));
      PLAN_ED = null; await cargaClub(); toast('Planificación guardada'); render();
    }catch(err){ toast('No se ha podido guardar: ' + ((err && err.message) || '')); b.disabled = false; }
  }
});
function vCoord(){
  var h = vAccesos() + (sinPlan() || PLAN_ED ? vMesos() : '') + weekNav(), end = addDays(S.week, 6), rows = [], low = [], high = [], pendientes = [];
  TEAMS.forEach(function(t){
    var list = weekDates(t.id, S.week), conf = 0, tiempo = 0, val = 0, valTot = 0;
    list.forEach(function(f){
      var s = sessionFor(t.id, f);
      if(s.estado === 'confirmada'){ conf++; var p = planState(s); if(p && p.k === 'ok') tiempo++; }
      else pendientes.push(s);
      if(s.estado === 'confirmada' && f <= today()) s.tareas.forEach(function(x){ valTot++; if(x.val) val++; });
    });
    rows.push('<tr><td><b>'+esc(t.n)+'</b></td><td class="n">'+list.length+'</td><td class="n">'+conf+'</td><td class="n">'+tiempo+'</td><td class="n">'+(valTot ? val+'/'+valTot : '–')+'</td><td>'+(list.length ? (conf === list.length ? '<span class="pill ok">Al día</span>' : '<span class="pill '+(list.some(function(f){ return f < today() && sessionFor(t.id,f).estado !== 'confirmada'; }) ? 'bad' : 'gold')+'">'+(list.length - conf)+' por confirmar</span>') : '<span class="pill">Sin días configurados</span>')+'</td></tr>');
  });
  Object.keys(S.sessions).forEach(function(id){ var s = S.sessions[id]; (s.tareas||[]).forEach(function(x){ if(x.val && x.val <= 2) low.push([s, x]); if(x.val >= 4) high.push([s, x]); }); });
  h += '<div class="section-h"><h2>Estado de la semana</h2><span>'+fdate(S.week,'short')+' – '+fdate(end,'short')+'</span></div>';
  h += '<div class="scroll"><table><thead><tr><th>Equipo</th><th>Sesiones</th><th>Confirmadas</th><th>Con antelación</th><th>Valorados</th><th>Estado</th></tr></thead><tbody>'+rows.join('')+'</tbody></table></div>';
  if(pendientes.length) h += '<div class="section-h"><h2>Por confirmar</h2><span>'+pendientes.length+' sesiones</span></div><ul class="list">'+pendientes.map(function(s){ return '<li><button type="button" class="item" data-act="open" data-t="'+s.equipo+'" data-f="'+s.fecha+'"><span class="date">'+fdate(s.fecha,'day')+'<small>'+fdate(s.fecha,'mon')+'</small></span><span><span class="iname">'+esc(team(s.equipo).n)+' · '+esc(PR[s.pr])+'</span><span class="tags">'+statusPills(s)+'</span></span><span aria-hidden="true">›</span></button></li>'; }).join('')+'</ul>';
  h += '<div class="grid2"><div class="card"><h3 style="font:700 20px/1.1 var(--display);margin-bottom:6px">Ejercicios que no han funcionado (1-2)</h3>'+(low.length ? '<ul style="margin:0;padding-left:18px">'+low.slice(0,12).map(function(a){ return '<li>'+esc(a[1].nombre)+' · '+esc(team(a[0].equipo).n)+', '+fdate(a[0].fecha,'short')+(a[1].valObs ? ' — '+esc(a[1].valObs) : '')+'</li>'; }).join('')+'</ul>' : '<p class="note">Ninguno todavía.</p>')+'</div>' +
    '<div class="card"><h3 style="font:700 20px/1.1 var(--display);margin-bottom:6px">Ejercicios para el banco del club (4-5)</h3>'+(high.length ? '<ul style="margin:0;padding-left:18px">'+high.slice(0,12).map(function(a){ return '<li>'+esc(a[1].nombre)+' · '+esc(team(a[0].equipo).n)+' ('+a[1].val+'/5)</li>'; }).join('')+'</ul>' : '<p class="note">Ninguno todavía.</p>')+'</div></div>';
  h += vFichasCoord();
  if(!(sinPlan() || PLAN_ED)) h += vMesos();
  h += '<div class="section-h"><h2>Días de entrenamiento</h2><span>Los borradores salen de estos días</span></div><div class="card" style="display:grid;gap:12px">';
  TEAMS.forEach(function(t){
    var d = teamDays(t);
    var al = teamAlt(t), altW = al ? addDays(monday(al.ref), al.par * 7) : '';
    var altTxt = '<span class="note alt-ed" style="margin:0;display:flex;gap:6px;align-items:center;flex-wrap:wrap;font-weight:400">Alterno: <select data-alt="d" data-t="'+t.id+'"'+(S.readOnly ? ' disabled' : '')+'><option value="">Ninguno</option>'+d.map(function(k){ return '<option value="'+k+'"'+(al && al.d === k ? ' selected' : '')+'>'+DOW[k]+'</option>'; }).join('')+'</select>'+(al ? ' una semana sí y otra no, desde la del <input type="date" data-alt="ref" data-t="'+t.id+'" value="'+esc(altW)+'"'+(S.readOnly ? ' disabled' : '')+'>' : '')+'</span>';
    h += '<div class="row" style="justify-content:space-between"><b style="font:600 18px/1 var(--display);min-width:150px">'+esc(t.n)+altTxt.replace('<span','<br><span')+'</b><div class="days">'+[1,2,3,4,5,6,0].map(function(k){ return '<label><input type="checkbox" data-act="day" data-t="'+t.id+'" data-d="'+k+'"'+(d.indexOf(k) >= 0 ? ' checked' : '')+(S.readOnly ? ' disabled' : '')+'>'+DOW[k].slice(0,3)+'</label>'; }).join('')+'</div></div>';
  });
  h += '</div>';
  h += '<div class="section-h"><h2>Banco de ejercicios</h2><span>'+BANK.length+' ejercicios con diagrama</span></div>';
  var fe = S.view.fe || 'todas';
  h += '<div class="chips" role="group" aria-label="Filtrar por etapa">'+['todas','ini','des','per','ren'].map(function(e){ return '<button type="button" class="chip" data-act="fe" data-e="'+e+'" aria-pressed="'+(fe === e)+'">'+(e === 'todas' ? 'Todas' : ETAPAS[e])+'</button>'; }).join('')+'</div>';
  var fs = S.view.fs || 'todas', FS = {todas:'Todas las partes', act:'Calentamiento', p1:'Primera parte', p2:'Segunda parte', abp:'Balón parado', par:'Tercera parte', fis:'Preparación física', por:'Porteros', cal:'Vuelta a la calma'};
  var inFs = function(b){ return fs === 'todas' || (fs === 'p1' ? ((b.s === 'rue' || b.s === 'pri') && !tiro(b)) : fs === 'p2' ? ((b.s === 'pri' || b.s === 'act') && tiro(b)) : fs === 'act' ? (b.s === 'act' && !tiro(b)) : b.s === fs); };
  h += '<div class="chips" role="group" aria-label="Filtrar por parte de la sesión" style="margin-top:8px">'+Object.keys(FS).map(function(e){ return '<button type="button" class="chip" data-act="fs" data-e="'+e+'" aria-pressed="'+(fs === e)+'">'+FS[e]+'</button>'; }).join('')+'</div>';
  var fm = S.view.fm || 'todas', FM = {todas:'Sala y campo', sala:'Solo fútbol sala', campo:'Solo fútbol campo'};
  h += '<div class="chips" role="group" aria-label="Filtrar por modalidad" style="margin-top:8px">'+Object.keys(FM).map(function(e){ return '<button type="button" class="chip" data-act="fm" data-e="'+e+'" aria-pressed="'+(fm === e)+'">'+FM[e]+'</button>'; }).join('')+'</div>';
  var bl = BANK.filter(function(b){ return (fe === 'todas' || b.e.indexOf(fe) >= 0) && inFs(b) && (fm === 'todas' || b.mod === fm); });
  h += leyenda() + '<p class="note">'+bl.length+' ejercicios. Cada ejercicio indica si es de sala, de campo o sirve para los dos.</p>';
  h += '<div class="bank">'+bl.map(function(b){ return '<div class="alt">'+pic(b, true)+'<b>'+esc(b.n)+'</b><small>'+MODS[b.mod]+' · '+esc(b.s === 'pri' ? 'Primera o segunda parte' : b.s === 'rue' ? 'Primera parte' : SLOTS[b.s])+(b.s === 'pri' ? (hasGoal(b) ? ' · con finalización' : ' · elementos') : '')+(b.pr ? ' · '+esc(PR[b.pr]) : '')+' · '+b.e.map(function(e){ return ETAPAS[e]; }).join(', ')+'</small></div>'; }).join('')+'</div>';
  if(S.dl && ME.owner) h += '<div class="row" style="margin-top:16px"><button type="button" class="btn ghost" data-act="export">Descargar todas las sesiones (para integrarlas en la app)</button></div>';
  return h;
}
function render(){
  if(S.acceso){ if(!document.getElementById('acceso')) app.innerHTML = vLogin(S.acceso, S.accesoMsg); return; }
  if(!S.ready){ app.innerHTML = '<p class="loading">Cargando…</p>'; return; }
  var y = window.scrollY;
  if(S.miBaja && S.view.name !== 'partido'){ app.innerHTML = vMiBaja(); }
  else if(S.view.name === 'session'){
    var s = S.view.s; if(s && S.sessions[s.id] && S.sessions[s.id] !== s && !s.dirty && (S.sessions[s.id].actualizado || 0) > (s.actualizado || 0)) S.view.s = JSON.parse(JSON.stringify(S.sessions[s.id]));
    app.innerHTML = vSession();
  } else if(S.view.name === 'partido') app.innerHTML = vPartido();
  else if(S.view.name === 'darBaja') app.innerHTML = vDarBaja();
  else if(S.view.name === 'partidos') app.innerHTML = vPartidosLista();
  else if(S.view.name === 'evjug') app.innerHTML = vEvJugador();
  else if(S.view.name === 'evaluar') app.innerHTML = vEvaluar();
  else if(S.view.name === 'evtabla') app.innerHTML = vEvTabla();
  else app.innerHTML = vHome();
  if(S.keepOpen){ var dd = document.querySelector('#t-' + S.keepOpen + ' .plan details'); if(dd) dd.open = true; S.keepOpen = null; }
  if(S.keepScroll){ window.scrollTo(0, y); S.keepScroll = false; }
}
function go(v){ S.view = v; render(); window.scrollTo(0,0); }
function stay(){ S.keepScroll = true; render(); }

