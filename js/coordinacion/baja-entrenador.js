'use strict';

/* ================= BAJA DE UN ENTRENADOR =================
   Coordinación elige «Baja con 30 días» o «Baja definitiva». Lo hace la base de datos (dar_baja_entrenador):
   aquí solo se pide y se enseña. Las fichas se quedan en el club, sin los apuntes privados. */
S.bajas = []; S.miBaja = null;
async function cargaBajas(){
  if(!SB || !CUENTA || !ME.owner) return;
  try{ var r = await SB.rpc('bajas_club', {c: CUENTA.club_id}); if(!r.error) S.bajas = r.data || []; }catch(e){}
  if(S.ready) softRender();
}
async function miraMiBaja(){
  if(!SB || !CUENTA) return;
  try{ var r = await SB.rpc('mi_baja', {c: CUENTA.club_id}); if(!r.error && typeof r.data === 'string' && r.data){ S.miBaja = r.data; S.readOnly = true; if(S.ready) render(); } }catch(e){}
}
function fechaLarga(ts){ var d = new Date(ts); return isNaN(d) ? '' : d.toLocaleDateString('es-ES', {day: 'numeric', month: 'long', year: 'numeric'}); }
function vBajasCoord(){
  if(!S.bajas.length) return '';
  return '<div class="card" style="margin-top:10px"><b style="font:700 19px/1.1 var(--display)">De baja (30 días)</b><p class="note" style="margin-top:4px">Solo pueden consultar y descargar sus fichas y apuntes. Se borran solos en la fecha indicada.</p><ul class="fp-lista">' +
    S.bajas.map(function(x){ return '<li><b>' + esc(x.nombre || 'Entrenador') + '</b> · se borra el ' + esc(fechaLarga(x.hasta)) + '</li>'; }).join('') + '</ul></div>';
}
/* Pantalla 4 */
function vDarBaja(){
  var u = S.view.u, nom = who(u), modo = S.view.modo || '30dias';
  var h = '<div class="subbar"><div class="inner"><button type="button" data-act="home">‹ Volver</button><span class="sbt">Coordinación · Entrenadores</span></div></div><main class="inner" style="max-width:640px">';
  h += '<div class="card fp-sec bj"><h2 class="fp-h3" style="font-size:26px">Dar de baja a ' + esc(nom) + '</h2><p class="note">Elige cómo quieres hacerlo.</p>' +
    '<div class="bj-ops" role="radiogroup" aria-label="Tipo de baja">' +
    '<button type="button" class="bj-op" role="radio" aria-checked="' + (modo === '30dias') + '" data-bj="modo" data-v="30dias"><b>Baja con 30 días</b><span>Le llega un correo. Durante 30 días puede entrar solo para consultar y descargar en PDF sus fichas y sus apuntes privados. Pasado ese plazo, se borran su cuenta y sus apuntes.</span></button>' +
    '<button type="button" class="bj-op" role="radio" aria-checked="' + (modo === 'definitiva') + '" data-bj="modo" data-v="definitiva"><b>Baja definitiva</b><span>Se borran hoy su cuenta y sus apuntes privados. Pierde el acceso al momento y no puede descargar nada.</span></button></div>' +
    '<p class="banner">En los dos casos, las <b>fichas de partido se quedan en el club</b> (todo menos los apuntes privados). Si también está en otro club de Metodix, allí no se toca nada.</p>' +
    '<div class="row" style="justify-content:flex-end;margin-top:14px"><button type="button" class="btn ghost" data-act="home">Cancelar</button>' +
    '<button type="button" class="btn' + (modo === 'definitiva' ? ' danger' : '') + '" data-bj="confirmar">' + (modo === 'definitiva' ? (S.view.seguro ? 'Pulsa otra vez: se borra ya' : 'Dar de baja definitiva') : 'Dar de baja con 30 días') + '</button></div></div>';
  return h + '</main>';
}
/* Lo que ve el entrenador durante sus 30 días */
function misFichas(){ return Object.keys(S.fichas).map(function(k){ return S.fichas[k]; }).filter(function(f){ return f.autor === ME.uid; }).sort(function(a, b){ return (b.fecha || '').localeCompare(a.fecha || ''); }); }
function vMiBaja(){
  var l = misFichas(), sueltos = Object.keys(S.apuntes).filter(function(k){ return S.apuntes[k] && !S.fichas[k]; });
  var h = '<main class="inner" style="max-width:720px"><div class="card fp-sec" style="border-top:6px solid var(--gold)"><h2 class="fp-h3" style="font-size:26px">Tu acceso a ' + esc(S.clubName || 'este club') + ' está de baja</h2>' +
    '<p>Hasta el <b>' + esc(fechaLarga(S.miBaja)) + '</b> puedes consultar y descargar en PDF tus fichas de partido y tus apuntes privados. No se puede editar nada.</p>' +
    '<p class="note">Ese día se borrarán tus apuntes privados y tu acceso a este club. Las fichas de partido se quedan en el club, sin tus apuntes.</p>' +
    (l.length || sueltos.length ? '<button type="button" class="btn" data-bj="pdfTodo">Descargar todo en PDF</button>' : '') + '</div>';
  h += '<div class="section-h"><h2>Mis fichas</h2><span>' + l.length + '</span></div>';
  h += l.length ? '<ul class="list">' + l.map(function(f){ var p = partidoDe(f.partido_id) || {};
    return '<li><div class="item" style="cursor:default"><span class="date partido-d">' + fdate(p.fecha || f.fecha, 'day') + '<small>' + fdate(p.fecha || f.fecha, 'mon') + '</small></span><span><span class="iname">' + esc(vsTxt(p)) + '</span><span class="isub">' + (S.apuntes[f.partido_id] ? 'Con tus apuntes privados' : 'Sin apuntes') + '</span>' +
      '<span class="row" style="margin-top:6px"><button type="button" class="btn small ghost" data-pt="abrir" data-id="' + esc(f.partido_id) + '">Ver</button><button type="button" class="btn small" data-bj="pdf" data-id="' + esc(f.partido_id) + '">PDF</button></span></span></div></li>';
  }).join('') + '</ul>' : '<p class="note">No tienes fichas de partido en este club.</p>';
  return h + '</main>';
}
