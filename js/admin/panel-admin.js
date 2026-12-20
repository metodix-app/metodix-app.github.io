'use strict';

/* ================= PANEL DE ADMINISTRACIÓN DE METODIX (solo administradores) ================= */
var APROP_EST = {pendiente: 'Pendiente', aprobada: 'Aprobada', preparada: 'Preparada para publicar', anadida: 'Ya en el banco', rechazada: 'Rechazada', enviada: 'Aprobada'};
async function cargaAdmin(){
  if(!SB || !CUENTA || !CUENTA.admin) return;
  var a = await SB.rpc('admin_propuestas'), b = await SB.rpc('admin_clubes');
  S.aprops = (a.data || []).map(function(x){ return Object.assign({}, x.data, {path: x.path, club_id: x.club_id, club: x.club}); });
  S.clubes = b.data || [];
  var rr = await SB.from('ejercicios').select('id,club_id,grupo,orden,estado,propuesta,data').eq('estado', 'revision');
  S.ejRevision = rr.data || [];
  S.adminOk = true;
  if(S.ready) softRender();
}
function nombreClub(id){ var c = S.clubes.find(function(x){ return x.id === id; }); return c ? c.nombre : ''; }
function aPropCard(p){
  var tt = null; try{ var c = S.clubes.find(function(x){ return x.id === p.club_id; }); var tl = (c && c.config && c.config.teams) || TEAMS; tt = tl.find(function(t){ return t.id === p.equipo; }); }catch(e){}
  var dest = p.destino === 'club' ? 'solo ' + p.club : 'banco común';
  var h = '<div style="border-top:1px dashed var(--line);padding-top:8px;display:grid;gap:4px">' +
    '<div class="row" style="justify-content:space-between"><b style="font:600 17px/1.15 var(--display)">' + esc(p.nombre || 'Sin nombre') + '</b><span class="pill ' + (p.estado === 'pendiente' ? 'mid' : p.estado === 'rechazada' ? 'bad' : 'ok') + '">' + esc(APROP_EST[p.estado] || p.estado) + (p.estado === 'aprobada' || p.estado === 'preparada' || p.estado === 'anadida' ? ' · ' + esc(dest) : '') + '</span></div>' +
    '<span class="isub">' + esc(p.club) + ' · ' + esc(p.autorNombre || 'Entrenador') + (tt ? ' · ' + esc(tt.n) : '') + (p.duracion ? ' · ' + esc(p.duracion) + ' min' : '') + (p.modalidad ? ' · ' + esc(p.modalidad) : '') + '</span>';
  if(p.objetivo) h += '<span style="font-size:14.5px"><b>Objetivo:</b> ' + esc(p.objetivo) + '</span>';
  h += '<div class="row"><button type="button" class="btn ghost small" data-adm="ver" data-p="' + esc(p.path) + '">Ver ficha</button>';
  if(p.estado === 'pendiente'){
    h += '<button type="button" class="btn small" data-adm="comun" data-p="' + esc(p.path) + '">Aprobar para el banco común</button>' +
      '<button type="button" class="btn ghost small" data-adm="club" data-p="' + esc(p.path) + '">Aprobar solo para ' + esc(p.club) + '</button>' +
      '<button type="button" class="btn danger small" data-adm="rechazar" data-p="' + esc(p.path) + '">Rechazar</button>';
  }
  return h + '</div></div>';
}
function ejPreview(r){
  var b = r.data || {};
  var h = '<div style="border-top:1px dashed var(--line);padding-top:10px;display:grid;gap:6px">' +
    '<div class="row" style="justify-content:space-between"><b style="font:600 17px/1.15 var(--display)">' + esc(b.n || r.id) + '</b><span class="pill gold">' + (r.club_id ? 'Solo ' + esc(nombreClub(r.club_id)) : 'Banco común') + '</span></div>';
  try{ if(b.d) h += '<div style="max-width:420px">' + diag(b.d) + '</div>'; else if(b.img) h += '<img src="' + esc(b.img) + '" alt="" style="max-width:420px;border-radius:10px">'; }catch(e){}
  if(b.o) h += '<span><b>Objetivo:</b> ' + esc(b.o) + '</span>';
  if(b.g) h += '<span><b>Organización:</b> ' + esc(b.g) + '</span>';
  if(b.c) h += '<span><b>Consignas:</b> ' + esc(b.c) + '</span>';
  h += '<span class="isub">' + esc(MODS[b.mod] || b.mod || '') + ' · ' + (b.e || []).map(function(e){ return ETAPAS[e] || e; }).join(', ') + (b.dur ? ' · ' + b.dur + ' min' : '') + '</span>';
  return h + '<div class="row"><button type="button" class="btn small" data-adm="publicar" data-id="' + esc(r.id) + '">Publicar en el banco</button><button type="button" class="btn danger small" data-adm="descartar" data-id="' + esc(r.id) + '">Descartar</button></div></div>';
}
function equiposForm(teams){
  return '<div id="adm-eqs" style="display:grid;gap:6px">' + teams.map(function(t, i){
    return '<div class="row adm-eq" style="align-items:end;flex-wrap:wrap">' +
      '<div class="field" style="flex:2;min-width:150px"><label>Equipo</label><input class="ae-n" value="' + esc(t.n || '') + '" data-id="' + esc(t.id || '') + '"></div>' +
      '<div class="field" style="flex:1;min-width:140px"><label>Etapa</label><select class="ae-e">' + Object.keys(ETAPAS).map(function(e){ return '<option value="' + e + '"' + (e === t.e ? ' selected' : '') + '>' + ETAPAS[e] + '</option>'; }).join('') + '</select></div>' +
      '<div class="field" style="flex:1;min-width:130px"><label>Modalidad</label><select class="ae-m">' + ['campo', 'sala'].map(function(m){ return '<option value="' + m + '"' + (m === t.mod ? ' selected' : '') + '>' + MODS[m] + '</option>'; }).join('') + '</select></div>' +
      '<button type="button" class="btn danger small" data-adm="quitaEq" data-i="' + i + '">Quitar</button></div>';
  }).join('') + '</div><button type="button" class="btn ghost small" data-adm="addEq">Añadir equipo</button>';
}
function vClubForm(){
  var c = S.view.clubEdit; if(!c) return '';
  var esN = !c.id;
  return '<div class="card" style="display:grid;gap:10px;margin-top:10px"><b style="font:700 19px/1.1 var(--display)">' + (esN ? 'Dar de alta un club' : 'Editar ' + esc(c.nombre)) + '</b>' +
    '<div class="grid2" style="margin-top:0"><div class="field"><label for="ac-cn">Nombre del club</label><input id="ac-cn" value="' + esc(c.nombre || '') + '"></div>' +
    '<div class="row" style="align-items:end"><div class="field"><label for="ac-c1">Color principal</label><input id="ac-c1" type="color" value="' + esc(c.color1 || '#0B5CAD') + '"></div>' +
    '<div class="field"><label for="ac-c2">Color secundario</label><input id="ac-c2" type="color" value="' + esc(c.color2 || '#C9A227') + '"></div></div></div>' +
    '<div class="field"><label for="ac-esc">Escudo (imagen)</label>' + (c.escudo ? '<img src="' + c.escudo + '" alt="" style="width:64px;height:64px;object-fit:contain;margin-bottom:6px">' : '') + '<input id="ac-esc" type="file" accept="image/*"></div>' +
    '<b style="font:600 16px/1.2 var(--display)">Equipos del club</b>' + equiposForm(c.teams || []) +
    '<p class="note" style="margin:0">' + (esN ? 'Usará la programación general de mesociclos hasta que se cargue la suya. Al guardar se crean sus códigos de alta.' : 'Si el club tiene programación propia, pásasela a Claude para cargarla.') + '</p>' +
    '<div class="row"><button type="button" class="btn" data-adm="guardaClub">' + (esN ? 'Dar de alta el club' : 'Guardar cambios') + '</button><button type="button" class="btn ghost" data-adm="cancelaClub">Cancelar</button></div></div>';
}
function vAdmin(){
  if(!S.adminOk) return '<div class="empty"><strong>Cargando…</strong>Leyendo los clubes y las propuestas.</div>';
  var pend = S.aprops.filter(function(p){ return p.estado === 'pendiente'; });
  var apr = S.aprops.filter(function(p){ return p.estado === 'aprobada' || p.estado === 'enviada'; });
  var h = '<div class="section-h"><h2>Propuestas de ejercicios</h2><span>' + pend.length + ' por revisar · ' + apr.length + ' aprobadas</span></div>' +
    '<div class="card" style="display:grid;gap:8px">' +
    (pend.length ? pend.map(aPropCard).join('') : '<p class="note" style="margin:0">No hay propuestas nuevas.</p>') +
    (apr.length ? '<div style="margin-top:6px;display:grid;gap:6px"><b style="font:600 16px/1.2 var(--display)">Aprobadas, para pasárselas a Claude</b><p class="note" style="margin:0">Abre un chat con Claude y escribe «revisa los ejercicios nuevos de Metodix». Los prepara con su diagrama y te aparecen abajo para publicarlos.</p>' + apr.map(aPropCard).join('') + '</div>' : '') +
    '</div>';
  h += '<div class="section-h"><h2>Preparados para publicar</h2><span>' + S.ejRevision.length + ' ejercicios</span></div><div class="card" style="display:grid;gap:8px">' +
    (S.ejRevision.length ? S.ejRevision.map(ejPreview).join('') : '<p class="note" style="margin:0">No hay ejercicios esperando.</p>') + '</div>';
  h += '<div class="section-h"><h2>Clubes</h2><span>' + S.clubes.length + ' en Metodix</span></div>';
  if(S.view.clubEdit) h += vClubForm();
  else h += '<div class="row" style="margin-bottom:10px"><button type="button" class="btn" data-adm="nuevoClub">Dar de alta un club</button></div>';
  h += S.clubes.map(function(c){
    var nt = (c.config && c.config.teams && c.config.teams.length) || 0, prop = !!(c.config && c.config.mesos && c.config.mesos.length);
    return '<div class="card" style="display:grid;gap:6px;margin-top:8px"><div class="row" style="justify-content:space-between">' +
      '<span class="row" style="align-items:center">' + (c.escudo ? '<img src="' + c.escudo + '" alt="" style="width:40px;height:40px;object-fit:contain">' : '<span style="width:40px;height:40px;border-radius:10px;background:linear-gradient(135deg,' + esc(c.color1) + ' 50%,' + esc(c.color2) + ' 50%)"></span>') +
      '<b style="font:700 18px/1.1 var(--display)">' + esc(c.nombre) + '</b></span>' +
      '<button type="button" class="btn ghost small" data-adm="editaClub" data-id="' + esc(c.id) + '">Editar</button></div>' +
      '<span class="isub">' + c.miembros + ' personas (' + c.coordinadores + ' en coordinación) · ' + (nt || 'sin') + ' equipos · ' + (prop ? 'programación propia' : 'programación general') + '</span>' +
      '<span style="font-size:14.5px">Código de coordinación: <b>' + esc(c.codigo_coordinacion) + '</b> · Código de entrenadores: <b>' + esc(c.codigo_entrenador) + '</b></span></div>';
  }).join('');
  return h;
}
function leeEquipos(){
  return Array.from(document.querySelectorAll('.adm-eq')).map(function(r){
    var n = r.querySelector('.ae-n').value.trim(), id = r.querySelector('.ae-n').dataset.id;
    if(!id) id = (n.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '').slice(0, 6) || 'eq') + Math.random().toString(36).slice(2, 5);
    var e = r.querySelector('.ae-e').value;
    return {id: id, n: n, e: e, mod: r.querySelector('.ae-m').value, dias: e === 'ini' ? [1, 3] : [1, 3, 5], dur: e === 'ini' ? 60 : 90};
  }).filter(function(t){ return t.n; });
}
document.addEventListener('click', async function(e){
  var b = e.target.closest('[data-adm]'); if(!b || !SB || !CUENTA || !CUENTA.admin) return;
  var a = b.dataset.adm, p = b.dataset.p ? S.aprops.find(function(x){ return x.path === b.dataset.p; }) : null;
  try{
    if(a === 'ver'){ if(p){ abreProp(Object.assign({}, p, {soloVer: 1})); } return; }
    if(a === 'nuevoClub'){ var g = await SB.from('config_general').select('data').eq('id', 'general').maybeSingle(); S.view.clubEdit = {teams: JSON.parse(JSON.stringify(((g.data && g.data.data) || {}).teams || []))}; render(); return; }
    if(a === 'editaClub'){ var c = S.clubes.find(function(x){ return x.id === b.dataset.id; }); S.view.clubEdit = {id: c.id, nombre: c.nombre, color1: c.color1, color2: c.color2, escudo: c.escudo, teams: JSON.parse(JSON.stringify((c.config && c.config.teams) || []))}; render(); return; }
    if(a === 'cancelaClub'){ S.view.clubEdit = null; render(); return; }
    if(a === 'addEq'){ S.view.clubEdit.nombre = document.getElementById('ac-cn').value; S.view.clubEdit.teams = leeEquipos().concat([{n: '', e: 'des', mod: 'campo'}]); render(); return; }
    if(a === 'quitaEq'){ S.view.clubEdit.nombre = document.getElementById('ac-cn').value; var l = leeEquipos(); l.splice(+b.dataset.i, 1); S.view.clubEdit.teams = l; render(); return; }
    b.disabled = true;
    if(a === 'guardaClub'){
      var ce = S.view.clubEdit, fi = document.getElementById('ac-esc'), esc0 = ce.escudo || '';
      if(fi && fi.files && fi.files[0]) esc0 = await fotoReducida(fi.files[0], 256, 'image/png');
      var eqs = leeEquipos();
      if(!eqs.length){ toast('Añade al menos un equipo.'); b.disabled = false; return; }
      var r = await SB.rpc('admin_guardar_club', {p_id: ce.id || null, p_nombre: document.getElementById('ac-cn').value, p_color1: document.getElementById('ac-c1').value, p_color2: document.getElementById('ac-c2').value, p_escudo: esc0, p_equipos: eqs});
      if(r.error) throw r.error;
      S.view.clubEdit = null;
      toast(ce.id ? 'Club guardado' : 'Club dado de alta. Pásale a su coordinador el código de coordinación.');
      await cargaAdmin();
      if(ce.id === CUENTA.club_id) location.reload();
    } else if((a === 'comun' || a === 'club' || a === 'rechazar') && p){
      var d = Object.assign({}, p); delete d.path; delete d.club_id; delete d.club;
      d.estado = a === 'rechazar' ? 'rechazada' : 'aprobada';
      if(a !== 'rechazar') d.destino = a;
      var c2 = document.getElementById('pf-coment'); if(c2 && c2.value.trim()) d.comentario = c2.value.trim();
      var r2 = await SB.rpc('admin_guardar_propuesta', {p_club: p.club_id, p_path: p.path, p_data: d});
      if(r2.error) throw r2.error;
      cierraProp(); toast(a === 'rechazar' ? 'Rechazada' : 'Aprobada'); await cargaAdmin();
    } else if(a === 'publicar' || a === 'descartar'){
      var ej = S.ejRevision.find(function(x){ return x.id === b.dataset.id; });
      var r3 = a === 'publicar' ? await SB.from('ejercicios').update({estado: 'publicado'}).eq('id', ej.id) : await SB.from('ejercicios').delete().eq('id', ej.id);
      if(r3.error) throw r3.error;
      if(ej.propuesta){
        var pr = S.aprops.find(function(x){ return x.path === ej.propuesta; });
        if(pr){ var d2 = Object.assign({}, pr); delete d2.path; delete d2.club_id; delete d2.club; d2.estado = a === 'publicar' ? 'anadida' : 'aprobada'; await SB.rpc('admin_guardar_propuesta', {p_club: pr.club_id, p_path: pr.path, p_data: d2}); }
      }
      toast(a === 'publicar' ? 'Publicado en el banco' : 'Descartado');
      await cargaAdmin();
      if(a === 'publicar') await cargaClub();
      softRender();
    }
  }catch(err){ toast('No se ha podido completar: ' + ((err && err.message) || '')); }
  b.disabled = false;
});

