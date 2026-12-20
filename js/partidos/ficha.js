'use strict';

/* ================= FICHA DE PARTIDO =================
   La ficha vive en la tabla fichas_partido (la escriben los entrenadores del equipo; coordinación solo la lee)
   y los apuntes privados en apuntes_privados (solo los lee quien los escribió). Lo comprueba la base de datos. */
S.fichas = {}; S.apuntes = {}; S.fichasOk = false; S.fichasErr = '';
var SISTEMAS = ['1-4-4-2', '1-4-3-3', '1-3-4-3', '1-4-2-3-1', '1-3-5-2', '1-5-3-2', '1-4-1-4-1', '1-3-3-1', '1-3-2-1', '1-2-3-1'];
var FASES = [
  ['ao', 'Ataque organizado', 'Ej.: 4 llegadas al área tras circular por dentro'],
  ['do', 'Defensa organizada', 'Ej.: 2 ocasiones claras concedidas en bloque medio'],
  ['tad', 'Transición ataque-defensa', 'Ej.: 3 robos tras pérdida en campo rival'],
  ['tda', 'Transición defensa-ataque', 'Ej.: 5 contraataques, 2 acabaron en tiro'],
  ['abpf', 'ABP a favor', 'Ej.: 6 córners, 2 remates a puerta'],
  ['abpc', 'ABP en contra', 'Ej.: 1 gol de falta lateral, 3 córners defendidos']
];
var FASES_TXT = '(ataque organizado, defensa organizada, transición ataque-defensa, transición defensa-ataque, ABP a favor, ABP en contra)';
var COMPETICIONES = ['Liga', 'Copa', 'Amistoso', 'Torneo'];
function faseNom(k){ var f = FASES.find(function(x){ return x[0] === k; }); return f ? f[1] : ''; }
function temporadaDe(f){ if(!f) return ''; var y = +f.slice(0, 4), m = +f.slice(5, 7), a = m >= 7 ? y : y - 1; return a + '-' + String(a + 1).slice(2); }
function rivalKey(n){ return String(n || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim(); }
/* Crear fichas: los entrenadores del equipo y coordinación (de cualquier equipo del club). */
function puedeFicha(tid){ return !!SB && !S.readOnly && (ME.teams.indexOf(tid) >= 0 || ME.owner); }
/* Editar una ficha que ya existe: los entrenadores del equipo; coordinación solo las que creó ella.
   Las de un entrenador, coordinación las ve en solo lectura y sin sus apuntes. (Lo mismo comprueba la base de datos.) */
function puedeEditarFicha(tid, fx){ if(!SB || S.readOnly) return false; if(ME.teams.indexOf(tid) >= 0) return true; return !!ME.owner && (!fx || fx.autor === ME.uid); }
function fichaDe(pid){ return S.fichas[pid] || null; }
/* Datos del partido: el documento del calendario o, si no se puede leer, la copia guardada en la ficha */
function partidoDe(pid){ var p = S.partidos[pid]; if(p) return p; var f = S.fichas[pid]; return f && f.data && f.data.partido ? Object.assign({id: pid, equipo: f.equipo}, f.data.partido) : null; }
function rivalesEquipo(tid){
  var vistos = {}, out = [];
  partidosDe(tid).slice().reverse().forEach(function(p){ var k = rivalKey(p.rival); if(k && !vistos[k]){ vistos[k] = 1; out.push(p.rival.trim()); } });
  return out.sort(function(a, b){ return a.localeCompare(b, 'es'); });
}
/* La ida: la ficha anterior contra el mismo rival en la misma temporada */
function fichaIda(p){
  var k = rivalKey(p.rival), t = temporadaDe(p.fecha);
  return Object.keys(S.fichas).map(function(id){ return S.fichas[id]; }).filter(function(f){
    return f.partido_id !== p.id && f.equipo === p.equipo && f.temporada === t && f.rival === k && (f.fecha || '') < p.fecha;
  }).sort(function(a, b){ return (b.fecha || '').localeCompare(a.fecha || ''); })[0] || null;
}
function idaOVuelta(p){ return fichaIda(p) || partidosDe(p.equipo).some(function(o){ return o.id !== p.id && rivalKey(o.rival) === rivalKey(p.rival) && temporadaDe(o.fecha) === temporadaDe(p.fecha) && o.fecha < p.fecha; }) ? 'Vuelta' : 'Ida'; }

async function cargaFichas(){
  if(!SB || !CUENTA) return;
  try{
    var r = await SB.from('fichas_partido').select('*').eq('club_id', CUENTA.club_id);
    if(r.error) throw r.error;
    var m = {}; (r.data || []).forEach(function(x){ m[x.partido_id] = x; }); S.fichas = m;
    var a = await SB.from('apuntes_privados').select('partido_id,texto').eq('club_id', CUENTA.club_id).eq('user_id', ME.uid);
    var ap = {}; (a.data || []).forEach(function(x){ ap[x.partido_id] = x.texto; }); S.apuntes = ap;
    S.fichasOk = true; S.fichasErr = '';
  }catch(e){ S.fichasErr = (e && e.message) || 'error'; }
  if(S.ready) softRender();
}

/* ---------- Apartado «Partidos» del equipo ---------- */
function vPartidosAcceso(t){
  if(!SB) return '';
  var temp = temporadaDe(today()), n = partidosDe(t.id).filter(function(p){ return temporadaDe(p.fecha) === temp; }).length;
  return '<button type="button" class="card fp-acceso" data-fp="lista" data-t="' + esc(t.id) + '"><span><b>Partidos</b><span class="isub">Temporada ' + esc(temp) + ' · ' + n + (n === 1 ? ' partido' : ' partidos') + ' · ficha de cada partido</span></span><span aria-hidden="true">›</span></button>';
}
function estadoFichaPill(p){
  var f = fichaDe(p.id);
  if(!f) return '<span class="pill">Sin ficha</span>';
  return f.estado === 'cerrada' ? '<span class="pill ok">Ficha cerrada</span>' : '<span class="pill mid">Ficha en borrador</span>';
}
function vPartidosLista(){
  var t = team(S.view.t); if(!t) return vHome();
  var temps = {}; partidosDe(t.id).forEach(function(p){ temps[temporadaDe(p.fecha)] = 1; });
  var actual = temporadaDe(today()); temps[actual] = 1;
  var temp = S.view.temp || actual, lista = partidosDe(t.id).filter(function(p){ return temporadaDe(p.fecha) === temp; });
  var h = '<div class="subbar"><div class="inner"><button type="button" data-act="home">‹ Volver</button><span class="sbt">' + esc(t.n) + ' · Partidos</span></div></div><main class="inner">';
  h += '<div class="section-h"><h2>Partidos</h2><span>Temporada ' + esc(temp) + '</span></div>';
  var tk = Object.keys(temps).sort().reverse();
  if(tk.length > 1) h += '<div class="row" style="margin-bottom:10px">' + tk.map(function(x){ return '<button type="button" class="chip" data-fp="temp" data-v="' + esc(x) + '" aria-pressed="' + (x === temp) + '">' + esc(x) + '</button>'; }).join('') + '</div>';
  if(S.fichasErr) h += '<p class="banner">Las fichas de partido todavía no están activadas en la base de datos (falta aplicar <b>fichas-partido.sql</b>).</p>';
  if(puedeFicha(t.id)) h += S.view.nuevo ? vNuevoPartidoFicha(t) : '<button type="button" class="btn" data-fp="nuevo" style="margin-bottom:12px">+ Nuevo partido</button>';
  if(ME.owner && ME.teams.indexOf(t.id) < 0) h += '<p class="note">Como coordinación puedes crear y rellenar fichas. Las que hace el entrenador las ves en solo lectura y sin sus apuntes privados.</p>';
  h += lista.length ? '<ul class="list">' + lista.map(function(p){
    return '<li><button type="button" class="item" data-pt="abrir" data-id="' + esc(p.id) + '"><span class="date partido-d">' + fdate(p.fecha, 'day') + '<small>' + fdate(p.fecha, 'mon') + '</small></span>' +
      '<span><span class="iname">' + esc(vsTxt(p)) + '</span><span class="isub">' + [p.tipo || 'Liga', p.jornada ? 'Jornada ' + p.jornada : '', idaOVuelta(p), p.local ? 'En casa' : 'Fuera'].filter(Boolean).map(esc).join(' · ') + '</span>' +
      '<span class="tags">' + resPill(p) + estadoFichaPill(p) + '</span></span><span aria-hidden="true">›</span></button></li>';
  }).join('') + '</ul>' : '<div class="empty"><strong>Sin partidos esta temporada</strong>' + (puedeFicha(t.id) ? 'Pulsa «Nuevo partido» para crear el primero.' : '') + '</div>';
  return h + '</main>';
}
function rivalSelect(t, sel, id){
  var rs = rivalesEquipo(t.id), nuevo = !rs.length || sel === '__nuevo__';
  return '<div class="field"><label for="' + id + '">Rival</label><select id="' + id + '" data-fp-rival>' +
    '<option value="">Elige el rival…</option>' + rs.map(function(r){ return '<option' + (sel === r ? ' selected' : '') + '>' + esc(r) + '</option>'; }).join('') +
    '<option value="__nuevo__"' + (nuevo ? ' selected' : '') + '>+ Rival nuevo…</option></select>' +
    '<input id="' + id + '-n" placeholder="Nombre del rival nuevo" style="margin-top:6px' + (nuevo ? '' : ';display:none') + '" autocomplete="off"></div>';
}
function vNuevoPartidoFicha(t){
  return '<div class="card fp-nuevo"><b class="fp-h3">Nuevo partido</b><div class="grid2" style="margin-top:8px">' +
    rivalSelect(t, '', 'nf-r') +
    '<div class="field"><label for="nf-f">Fecha</label><input id="nf-f" type="date" value="' + esc(today()) + '"></div>' +
    '<div class="field"><label for="nf-h">Hora</label><input id="nf-h" type="time"></div>' +
    '<div class="field"><label for="nf-c">Campo</label><input id="nf-c"></div>' +
    '<div class="field"><label for="nf-t">Competición</label><select id="nf-t">' + COMPETICIONES.map(function(c){ return '<option>' + c + '</option>'; }).join('') + '</select></div>' +
    '<div class="field"><label for="nf-l">Condición</label><select id="nf-l"><option value="1">Local</option><option value="0">Visitante</option></select></div>' +
    '<div class="field"><label for="nf-j">Jornada</label><input id="nf-j" inputmode="numeric" maxlength="4"></div></div>' +
    '<div class="row" style="margin-top:8px"><button type="button" class="btn" data-fp="crear" data-t="' + esc(t.id) + '">Crear partido</button><button type="button" class="btn ghost" data-fp="nuevoNo">Cancelar</button></div></div>';
}

/* ---------- La ficha ---------- */
function fichaVacia(){ return {sisPropio: '', sisRival: '', cambios: [], goles: [], fases: {}, rivalTxt: '', mas: [], menos: [], idaVuelta: ''}; }
function sisSelect(id, val){
  var otro = val && SISTEMAS.indexOf(val) < 0;
  return '<select id="' + id + '" data-fp-sis>' + '<option value="">—</option>' + SISTEMAS.map(function(s){ return '<option' + (s === val ? ' selected' : '') + '>' + s + '</option>'; }).join('') +
    '<option value="__otro__"' + (otro ? ' selected' : '') + '>Otro…</option></select>' +
    '<input id="' + id + '-o" placeholder="Escribe el sistema (p. ej. 1-4-4-1-1)" maxlength="20" value="' + esc(otro ? val : '') + '" style="margin-top:6px' + (otro ? '' : ';display:none') + '">';
}
function sisVal(id){ var s = document.getElementById(id); if(!s) return ''; return s.value === '__otro__' ? (document.getElementById(id + '-o').value || '').trim() : s.value; }
function v(id){ var el = document.getElementById(id); return el ? el.value : ''; }
/* Pasa lo escrito en pantalla a la copia de trabajo (S.view.f) */
function leerFicha(){
  var f = S.view.f, p = S.view.pd; if(!f) return;
  p.rival = (v('fd-r') === '__nuevo__' ? v('fd-r-n') : v('fd-r')).trim() || p.rival;
  p.fecha = v('fd-f') || p.fecha; p.hora = v('fd-h'); p.campo = v('fd-c').trim(); p.tipo = v('fd-t'); p.local = v('fd-l') === '1'; p.jornada = v('fd-j').trim();
  p.gf = v('fd-gf') === '' ? null : +v('fd-gf'); p.gc = v('fd-gc') === '' ? null : +v('fd-gc');
  f.idaVuelta = v('fd-iv'); f.sisPropio = sisVal('fd-sp'); f.sisRival = sisVal('fd-sr');
  f.cambios = f.cambios.map(function(c, i){ return {eq: v('fc-eq-' + i), min: v('fc-min-' + i), marcador: v('fc-mar-' + i).trim(), de: sisVal('fc-de-' + i), a: sisVal('fc-a-' + i), motivo: v('fc-mot-' + i).trim()}; });
  f.goles = f.goles.map(function(g, i){ return {lado: v('fg-lado-' + i), min: v('fg-min-' + i), origen: v('fg-or-' + i), desc: v('fg-desc-' + i).trim()}; });
  FASES.forEach(function(x){ var o = f.fases[x[0]] || {}; o.t = v('ff-' + x[0]).slice(0, 150).trim(); f.fases[x[0]] = o; });
  f.rivalTxt = v('fd-rival-txt').trim();
  ['mas', 'menos'].forEach(function(l){ f[l] = f[l].map(function(j, i){ return {dorsal: v('fj-' + l + '-d-' + i).trim(), pos: v('fj-' + l + '-p-' + i).trim(), txt: v('fj-' + l + '-t-' + i).trim()}; }); });
  S.view.apunte = v('fd-apuntes');
}
function vPartido(){
  var p0 = partidoDe(S.view.id); if(!p0) return vHome();
  var t = team(p0.equipo), fx = fichaDe(p0.id);
  var mia = puedeEditarFicha(p0.equipo, fx), edita = mia && !(fx && fx.estado === 'cerrada' && !S.view.reabrir);
  if(!edita) return vFichaLectura(p0, fx, mia);
  if(!S.view.f){ S.view.f = Object.assign(fichaVacia(), fx ? JSON.parse(JSON.stringify(fx.data || {})) : {}); S.view.pd = JSON.parse(JSON.stringify(p0)); S.view.apunte = S.apuntes[p0.id] || ''; }
  var f = S.view.f, p = S.view.pd, ida = fichaIda(p);
  var h = '<div class="subbar"><div class="inner"><button type="button" data-fp="lista" data-t="' + esc(p.equipo) + '">‹ Partidos</button><span class="sbt">' + esc(t ? t.n : '') + ' · Ficha de partido</span></div></div><main class="inner fp">';
  h += '<div class="fp-cab"><div><span class="fp-eyebrow">' + esc([p.jornada ? 'Jornada ' + p.jornada : '', f.idaVuelta || idaOVuelta(p)].filter(Boolean).join(' · ')) + '</span><h2>' + esc(vsTxt(p)) + '</h2>' +
    '<span class="isub">' + (fx ? (fx.estado === 'cerrada' ? 'Ficha cerrada (reabierta para editar)' : 'Borrador guardado ' + esc(horaCorta(fx.actualizado))) : 'Ficha nueva') + ' · ' + (ME.teams.indexOf(p.equipo) >= 0 ? 'La ve coordinación, sin tus apuntes' : 'Ficha de coordinación; el entrenador del equipo también puede completarla') + '</span></div></div>';
  if(ida) h += vResumenIda(ida);
  // Datos
  h += '<section class="card fp-sec"><h3 class="fp-h3">Datos del partido</h3><div class="grid2">' + rivalSelect(t, p.rival, 'fd-r') +
    '<div class="field"><label for="fd-f">Fecha</label><input id="fd-f" type="date" value="' + esc(p.fecha) + '"></div>' +
    '<div class="field"><label for="fd-h">Hora</label><input id="fd-h" type="time" value="' + esc(p.hora || '') + '"></div>' +
    '<div class="field"><label for="fd-c">Campo</label><input id="fd-c" value="' + esc(p.campo || '') + '"></div>' +
    '<div class="field"><label for="fd-t">Competición</label><select id="fd-t">' + COMPETICIONES.map(function(c){ return '<option' + ((p.tipo || 'Liga') === c ? ' selected' : '') + '>' + c + '</option>'; }).join('') + '</select></div>' +
    '<div class="field"><label for="fd-l">Condición</label><select id="fd-l"><option value="1"' + (p.local ? ' selected' : '') + '>Local</option><option value="0"' + (p.local ? '' : ' selected') + '>Visitante</option></select></div>' +
    '<div class="field"><label for="fd-j">Jornada</label><input id="fd-j" inputmode="numeric" maxlength="4" value="' + esc(p.jornada || '') + '"></div>' +
    '<div class="field"><label for="fd-iv">Ida o vuelta</label><select id="fd-iv">' + ['', 'Ida', 'Vuelta'].map(function(x){ return '<option value="' + x + '"' + ((f.idaVuelta || '') === x ? ' selected' : '') + '>' + (x || 'Automático (' + idaOVuelta(p) + ')') + '</option>'; }).join('') + '</select></div></div></section>';
  // Sistemas
  h += '<section class="card fp-sec"><h3 class="fp-h3">Sistemas de juego</h3><p class="note">Sistema con el que empieza cada equipo y cada cambio durante el partido.</p><div class="grid2">' +
    '<div class="field"><label for="fd-sp">Sistema inicial · ' + esc(S.clubName || 'Nosotros') + '</label>' + sisSelect('fd-sp', f.sisPropio) + '</div>' +
    '<div class="field"><label for="fd-sr">Sistema inicial · Rival</label>' + sisSelect('fd-sr', f.sisRival) + '</div></div>' +
    '<h4 class="fp-h4">Cambios de sistema</h4>' + f.cambios.map(function(c, i){
      return '<div class="fp-fila"><div class="grid2">' +
        '<div class="field"><label for="fc-eq-' + i + '">Equipo</label><select id="fc-eq-' + i + '"><option value="propio"' + (c.eq === 'propio' ? ' selected' : '') + '>Propio</option><option value="rival"' + (c.eq === 'rival' ? ' selected' : '') + '>Rival</option></select></div>' +
        '<div class="row fp-mini"><div class="field"><label for="fc-min-' + i + '">Minuto</label><input id="fc-min-' + i + '" type="number" min="0" max="130" value="' + esc(c.min || '') + '"></div>' +
        '<div class="field"><label for="fc-mar-' + i + '">Marcador</label><input id="fc-mar-' + i + '" placeholder="2-0" maxlength="7" value="' + esc(c.marcador || '') + '"></div></div>' +
        '<div class="field"><label for="fc-de-' + i + '">Sistema anterior</label>' + sisSelect('fc-de-' + i, c.de) + '</div>' +
        '<div class="field"><label for="fc-a-' + i + '">Sistema nuevo</label>' + sisSelect('fc-a-' + i, c.a) + '</div></div>' +
        '<div class="field"><label for="fc-mot-' + i + '">Motivo (una línea)</label><input id="fc-mot-' + i + '" maxlength="120" value="' + esc(c.motivo || '') + '"></div>' +
        '<button type="button" class="btn small ghost" data-fp="quitar" data-l="cambios" data-i="' + i + '">Quitar cambio</button></div>';
    }).join('') + '<button type="button" class="btn small" data-fp="anadir" data-l="cambios">+ Añadir cambio</button></section>';
  // Resultado y goles
  h += '<section class="card fp-sec"><h3 class="fp-h3">Resultado</h3><div class="fp-marcador"><div class="field"><label for="fd-gf">' + esc(S.clubName || 'Nosotros') + '</label><input id="fd-gf" type="number" min="0" max="99" value="' + esc(p.gf == null ? '' : p.gf) + '"></div><span aria-hidden="true">–</span>' +
    '<div class="field"><label for="fd-gc">' + esc(p.rival || 'Rival') + '</label><input id="fd-gc" type="number" min="0" max="99" value="' + esc(p.gc == null ? '' : p.gc) + '"></div></div>' +
    '<h4 class="fp-h4">Origen de cada gol</h4>' + f.goles.map(function(g, i){
      return '<div class="fp-fila"><div class="grid2"><div class="row fp-mini"><div class="field"><label for="fg-lado-' + i + '">Gol</label><select id="fg-lado-' + i + '"><option value="favor"' + (g.lado !== 'contra' ? ' selected' : '') + '>A favor</option><option value="contra"' + (g.lado === 'contra' ? ' selected' : '') + '>En contra</option></select></div>' +
        '<div class="field"><label for="fg-min-' + i + '">Minuto</label><input id="fg-min-' + i + '" type="number" min="0" max="130" value="' + esc(g.min || '') + '"></div></div>' +
        '<div class="field"><label for="fg-or-' + i + '">Origen</label><select id="fg-or-' + i + '"><option value="">Elige…</option>' + FASES.map(function(x){ return '<option value="' + x[0] + '"' + (g.origen === x[0] ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select></div></div>' +
        '<div class="field"><label for="fg-desc-' + i + '">Cómo llegó el gol</label><input id="fg-desc-' + i + '" maxlength="150" value="' + esc(g.desc || '') + '" placeholder="Ej.: pérdida del pivote en salida y disparo desde la frontal"></div>' +
        '<button type="button" class="btn small ghost" data-fp="quitar" data-l="goles" data-i="' + i + '">Quitar gol</button></div>';
    }).join('') + '<button type="button" class="btn small" data-fp="anadir" data-l="goles">+ Añadir gol</button></section>';
  // Valoración propia
  h += '<section class="card fp-sec"><h3 class="fp-h3">Valoración de nuestro equipo</h3><p class="note">Nota de 1 a 5 y una frase basada en hechos, no en opiniones (máx. 150 caracteres).</p>' + FASES.map(function(x){
    var o = f.fases[x[0]] || {}, txt = o.t || '';
    return '<div class="fp-fase"><div class="fp-fase-top"><b id="fl-' + x[0] + '">' + x[1] + '</b><span class="fp-notas" role="radiogroup" aria-labelledby="fl-' + x[0] + '">' + [1, 2, 3, 4, 5].map(function(n){
      return '<button type="button" class="fp-nota" role="radio" aria-checked="' + (o.n === n) + '" aria-label="Nota ' + n + '" data-fp="nota" data-k="' + x[0] + '" data-n="' + n + '">' + n + '</button>'; }).join('') + '</span></div>' +
      '<textarea id="ff-' + x[0] + '" maxlength="150" rows="2" aria-labelledby="fl-' + x[0] + '" placeholder="' + esc(x[2]) + '" data-fp-cont="fc-' + x[0] + '">' + esc(txt) + '</textarea><span class="fp-cont" id="fc-' + x[0] + '">' + txt.length + '/150</span></div>';
  }).join('') + '</section>';
  // Rival
  h += '<section class="card fp-sec"><h3 class="fp-h3">Valoración del rival</h3><p class="note">' + FASES_TXT + '</p><textarea id="fd-rival-txt" rows="5" aria-label="Valoración del rival">' + esc(f.rivalTxt || '') + '</textarea></section>';
  h += '<section class="card fp-sec"><h3 class="fp-h3">Jugadores del rival</h3>' + [['mas', 'Más daño nos hicieron'], ['menos', 'Menos daño nos hicieron']].map(function(l){
    return '<h4 class="fp-h4">' + l[1] + '</h4>' + f[l[0]].map(function(j, i){
      var b = 'fj-' + l[0];
      return '<div class="fp-jug"><div class="field"><label for="' + b + '-d-' + i + '">Dorsal</label><input id="' + b + '-d-' + i + '" inputmode="numeric" maxlength="3" value="' + esc(j.dorsal || '') + '"></div>' +
        '<div class="field"><label for="' + b + '-p-' + i + '">Posición</label><input id="' + b + '-p-' + i + '" maxlength="30" value="' + esc(j.pos || '') + '"></div>' +
        '<div class="field fp-jug-t"><label for="' + b + '-t-' + i + '">Una línea</label><input id="' + b + '-t-' + i + '" maxlength="120" value="' + esc(j.txt || '') + '"></div>' +
        '<button type="button" class="btn small ghost" data-fp="quitar" data-l="' + l[0] + '" data-i="' + i + '" aria-label="Quitar jugador">Quitar</button></div>';
    }).join('') + '<button type="button" class="btn small" data-fp="anadir" data-l="' + l[0] + '">+ Añadir jugador</button>';
  }).join('') + '</section>';
  // Apuntes privados
  h += '<section class="card fp-sec fp-priv"><h3 class="fp-h3"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg> Mis apuntes privados</h3>' +
    '<p class="note"><b>Solo los ves tú.</b> Coordinación no tiene acceso a este apartado.</p><textarea id="fd-apuntes" rows="5" maxlength="5000" aria-label="Mis apuntes privados">' + esc(S.view.apunte || '') + '</textarea></section>';
  h += '<div class="fp-acciones"><button type="button" class="btn ghost" data-fp="guardar">Guardar</button><button type="button" class="btn" data-fp="cerrar">Cerrar ficha</button></div>';
  return h + '</main>';
}
function horaCorta(ts){ if(!ts) return ''; var d = new Date(ts); return isNaN(d) ? '' : d.toLocaleDateString('es-ES', {day: '2-digit', month: '2-digit'}) + ' ' + d.toLocaleTimeString('es-ES', {hour: '2-digit', minute: '2-digit'}); }
function golesTxt(f, lado){
  var gs = (f.goles || []).filter(function(g){ return (g.lado || 'favor') === lado; });
  return gs.length ? gs.map(function(g){ return (faseNom(g.origen) || 'Sin origen') + (g.min ? ' (' + g.min + '′)' : '') + (g.desc ? ': ' + g.desc : ''); }).join('; ') : 'Ninguno';
}
function jugadoresHtml(f){
  var l = [];
  (f.mas || []).forEach(function(j){ l.push([j, 'Más daño']); }); (f.menos || []).forEach(function(j){ l.push([j, 'Menos daño']); });
  return l.length ? '<ul class="fp-jl">' + l.map(function(x){ return '<li><span class="fp-dorsal">' + esc(x[0].dorsal || '–') + '</span><span><b>' + esc(x[1]) + '</b>' + (x[0].pos ? ' · ' + esc(x[0].pos) : '') + '<br>' + esc(x[0].txt || '') + '</span></li>'; }).join('') + '</ul>' : '<p class="note">Sin jugadores anotados.</p>';
}
function notasHtml(f){
  return '<div class="fp-notas-res">' + FASES.map(function(x){ var o = (f.fases || {})[x[0]] || {}; return '<div><span>' + x[1] + '</span><b>' + (o.n || '–') + '</b></div>'; }).join('') + '</div>';
}
/* Pantalla 2: resumen de la ida arriba de la ficha de vuelta */
function vResumenIda(ida){
  var pi = partidoDe(ida.partido_id) || {}, f = ida.data || {};
  var cambiosR = (f.cambios || []).filter(function(c){ return c.eq === 'rival'; });
  var h = '<section class="card fp-ida"><span class="fp-eyebrow">Ya jugasteis contra este rival</span><h3 class="fp-h3">Ida' + (pi.jornada ? ' · Jornada ' + esc(pi.jornada) : '') + (resTxt(pi) ? ' · ' + esc(vsTxt(pi)) + ' ' + esc(resTxt(pi)) : '') + '</h3>';
  h += '<div class="fp-ida-g"><div><h4 class="fp-h4">Sistemas del rival</h4><p>Empezaron en <b>' + esc(f.sisRival || '—') + '</b>.' + cambiosR.map(function(c){ return ' Min. ' + esc(c.min || '?') + (c.marcador ? ', con ' + esc(c.marcador) : '') + ': pasaron a <b>' + esc(c.a || '?') + '</b>' + (c.motivo ? ' (' + esc(c.motivo) + ')' : '') + '.'; }).join('') + '</p></div>';
  h += '<div><h4 class="fp-h4">Goles de la ida</h4><p><b>A favor:</b> ' + esc(golesTxt(f, 'favor')) + '.<br><b>En contra:</b> ' + esc(golesTxt(f, 'contra')) + '.</p></div></div>';
  h += '<h4 class="fp-h4">Cómo jugó el rival en la ida</h4><p class="fp-texto">' + esc(f.rivalTxt || 'Sin valoración.') + '</p>';
  h += '<h4 class="fp-h4">Jugadores a tener en cuenta</h4>' + jugadoresHtml(f);
  h += '<h4 class="fp-h4">Cómo estuvimos nosotros en la ida</h4><p class="note">Nota de 1 a 5 por fase.</p>' + notasHtml(f);
  var ap = S.apuntes[ida.partido_id];
  if(ap) h += '<div class="fp-priv-res"><h4 class="fp-h4">Tus apuntes privados de la ida · solo los ves tú</h4><p class="fp-texto">' + esc(ap) + '</p></div>';
  return h + '<button type="button" class="btn small ghost" data-pt="abrir" data-id="' + esc(ida.partido_id) + '">Abrir ficha completa de la ida</button></section>';
}
/* Pantalla 3: ficha en solo lectura (coordinación, o el entrenador con la ficha cerrada) */
function vFichaLectura(p, fx, esMio){
  var t = team(p.equipo), f = (fx && fx.data) || {}, coord = ME.owner && !esMio;
  var h = '<div class="subbar"><div class="inner">' + (S.miBaja ? '<button type="button" data-act="home">‹ Mis fichas</button>' : '<button type="button" data-fp="lista" data-t="' + esc(p.equipo) + '">‹ Partidos</button>') + '<span class="sbt">' + esc(t ? t.n : '') + ' · Ficha de partido' + (coord ? ' · Coordinación' : '') + '</span></div></div><main class="inner fp">';
  h += '<div class="fp-cab"><div><span class="fp-eyebrow">' + esc([p.jornada ? 'Jornada ' + p.jornada : '', f.idaVuelta || idaOVuelta(p)].filter(Boolean).join(' · ')) + '</span><h2>' + esc(vsTxt(p)) + '</h2>' +
    '<span class="isub">' + (fx ? 'Ficha de ' + esc(fx.autor_nombre || 'el entrenador') + ' · ' + (fx.estado === 'cerrada' ? 'cerrada el ' + esc(new Date(fx.cerrada_en).toLocaleDateString('es-ES')) : 'en borrador') : 'El entrenador todavía no ha rellenado la ficha') + '</span></div>' +
    (coord && fx && SB ? '<button type="button" class="btn" data-fp="comentar">Comentar al entrenador (correo)</button>' : '') + '</div>';
  if(coord && S.view.comentar) h += '<section class="card fp-sec"><h3 class="fp-h3">Comentario para ' + esc(fx.autor_nombre || 'el entrenador') + '</h3><p class="note">Le llega por correo con un enlace a esta ficha. El comentario no se guarda en Metodix.</p>' +
    '<textarea id="fp-com" rows="5" maxlength="3000" aria-label="Comentario"></textarea><div class="row" style="margin-top:8px"><button type="button" class="btn" data-fp="enviarCom">Enviar correo</button><button type="button" class="btn ghost" data-fp="comentarNo">Cancelar</button></div></section>';
  if(esMio && !coord && fichaIda(p)) h += vResumenIda(fichaIda(p));
  h += '<section class="card fp-sec"><h3 class="fp-h3">Datos del partido</h3><dl class="fp-datos">' + [['Rival', p.rival], ['Fecha', fdate(p.fecha, 'short')], ['Hora', p.hora], ['Campo', p.campo], ['Competición', p.tipo || 'Liga'], ['Condición', p.local ? 'Local' : 'Visitante'], ['Jornada', p.jornada], ['Ida o vuelta', f.idaVuelta || idaOVuelta(p)]]
    .map(function(d){ return '<div><dt>' + d[0] + '</dt><dd>' + esc(d[1] || '—') + '</dd></div>'; }).join('') + '</dl></section>';
  if(!fx) return h + '</main>';
  h += '<section class="card fp-sec"><h3 class="fp-h3">Sistemas de juego</h3><dl class="fp-datos"><div><dt>Sistema inicial · ' + esc(S.clubName || 'Nosotros') + '</dt><dd>' + esc(f.sisPropio || '—') + '</dd></div><div><dt>Sistema inicial · Rival</dt><dd>' + esc(f.sisRival || '—') + '</dd></div></dl>' +
    ((f.cambios || []).length ? '<h4 class="fp-h4">Cambios de sistema</h4><ul class="fp-lista">' + f.cambios.map(function(c){ return '<li><b>' + (c.eq === 'rival' ? 'Rival' : 'Propio') + ' · ' + esc(c.min || '?') + '′' + (c.marcador ? ' · ' + esc(c.marcador) : '') + '</b> ' + esc((c.de || '?') + ' → ' + (c.a || '?')) + (c.motivo ? '<br><span class="isub">' + esc(c.motivo) + '</span>' : '') + '</li>'; }).join('') + '</ul>' : '') + '</section>';
  h += '<section class="card fp-sec"><h3 class="fp-h3">Resultado</h3><p class="fp-res-big">' + esc(resTxt(p) || '—') + '</p>' +
    ((f.goles || []).length ? '<h4 class="fp-h4">Origen de cada gol</h4><ul class="fp-lista">' + f.goles.map(function(g){ return '<li><b>' + (g.min ? esc(g.min) + '′ · ' : '') + (g.lado === 'contra' ? 'En contra' : 'A favor') + ' · ' + esc(faseNom(g.origen) || 'Sin origen') + '</b>' + (g.desc ? '<br><span class="isub">' + esc(g.desc) + '</span>' : '') + '</li>'; }).join('') + '</ul>' : '') + '</section>';
  h += '<section class="card fp-sec"><h3 class="fp-h3">Valoración de nuestro equipo</h3>' + FASES.map(function(x){ var o = (f.fases || {})[x[0]] || {};
    return '<div class="fp-fase"><div class="fp-fase-top"><b>' + x[1] + '</b><span class="fp-notas">' + [1, 2, 3, 4, 5].map(function(n){ return '<span class="fp-nota' + (o.n === n ? ' on' : '') + '">' + n + '</span>'; }).join('') + '</span></div><p class="fp-texto">' + esc(o.t || '—') + '</p></div>'; }).join('') + '</section>';
  h += '<section class="card fp-sec"><h3 class="fp-h3">Valoración del rival</h3><p class="note">' + FASES_TXT + '</p><p class="fp-texto">' + esc(f.rivalTxt || '—') + '</p></section>';
  h += '<section class="card fp-sec"><h3 class="fp-h3">Jugadores del rival</h3>' + jugadoresHtml(f) + '</section>';
  if(!coord && S.apuntes[p.id]) h += '<section class="card fp-sec fp-priv"><h3 class="fp-h3">Mis apuntes privados</h3><p class="note"><b>Solo los ves tú.</b></p><p class="fp-texto">' + esc(S.apuntes[p.id]) + '</p></section>';
  if(esMio && !coord && !S.readOnly) h += '<div class="fp-acciones"><button type="button" class="btn ghost" data-fp="reabrir">Reabrir para editar</button></div>';
  return h + '</main>';
}

/* ---------- Coordinación: todas las fichas del club ---------- */
function vFichasCoord(){
  if(!SB || !ME.owner) return '';
  var l = Object.keys(S.fichas).map(function(k){ return S.fichas[k]; }).filter(function(f){ return partidoDe(f.partido_id); })
    .sort(function(a, b){ return (b.fecha || '').localeCompare(a.fecha || ''); });
  var h = '<div class="section-h"><h2>Fichas de partido</h2><span>' + l.length + '</span></div>';
  if(S.fichasErr) return h + '<p class="banner">Falta aplicar <b>fichas-partido.sql</b> en la base de datos.</p>';
  if(!l.length) return h + '<p class="note">Todavía no hay fichas. Las rellenan los entrenadores desde «Partidos» en su equipo.</p>';
  return h + '<ul class="list">' + l.slice(0, S.view.fichasTodas ? 500 : 6).map(function(f){ var p = partidoDe(f.partido_id), t = team(f.equipo);
    return '<li><button type="button" class="item" data-pt="abrir" data-id="' + esc(p.id) + '"><span class="date partido-d">' + fdate(p.fecha, 'day') + '<small>' + fdate(p.fecha, 'mon') + '</small></span><span><span class="iname">' + esc((t ? t.n + ' · ' : '') + vsTxt(p)) + '</span><span class="isub">' + esc(f.autor_nombre || '') + '</span><span class="tags">' + resPill(p) + estadoFichaPill(p) + '</span></span><span aria-hidden="true">›</span></button></li>';
  }).join('') + '</ul>' + (l.length > 6 && !S.view.fichasTodas ? '<button type="button" class="btn small ghost" data-fp="todas">Ver las ' + l.length + ' fichas</button>' : '');
}

/* ---------- Acciones ---------- */
document.addEventListener('change', function(e){
  var s = e.target;
  if(s.matches('[data-fp-sis]')){ var o = document.getElementById(s.id + '-o'); if(o){ o.style.display = s.value === '__otro__' ? '' : 'none'; if(s.value === '__otro__') o.focus(); } }
  if(s.matches('[data-fp-rival]')){ var n = document.getElementById(s.id + '-n'); if(n){ n.style.display = s.value === '__nuevo__' ? '' : 'none'; if(s.value === '__nuevo__') n.focus(); } }
});
document.addEventListener('input', function(e){
  var s = e.target; if(s.dataset && s.dataset.fpCont){ var c = document.getElementById(s.dataset.fpCont); if(c) c.textContent = s.value.length + '/150'; }
});
document.addEventListener('click', async function(e){
  var b = e.target.closest('[data-fp]'); if(!b) return;
  var a = b.dataset.fp;
  if(a === 'lista'){ go({name: 'partidos', t: b.dataset.t}); return; }
  if(a === 'temp'){ S.view.temp = b.dataset.v; stay(); return; }
  if(a === 'nuevo'){ S.view.nuevo = true; stay(); return; }
  if(a === 'nuevoNo'){ S.view.nuevo = false; stay(); return; }
  if(a === 'todas'){ S.view.fichasTodas = true; stay(); return; }
  if(a === 'comentar'){ S.view.comentar = true; stay(); setTimeout(function(){ var t = document.getElementById('fp-com'); if(t) t.focus(); }, 50); return; }
  if(a === 'comentarNo'){ S.view.comentar = false; stay(); return; }
  if(a === 'reabrir'){ S.view.reabrir = true; S.view.f = null; stay(); return; }
  if(a === 'anadir' || a === 'quitar' || a === 'nota'){
    leerFicha(); var f = S.view.f;
    if(a === 'anadir') f[b.dataset.l].push(b.dataset.l === 'cambios' ? {eq: 'rival'} : b.dataset.l === 'goles' ? {lado: 'favor'} : {});
    else if(a === 'quitar') f[b.dataset.l].splice(+b.dataset.i, 1);
    else { var o = f.fases[b.dataset.k] || {}; o.n = o.n === +b.dataset.n ? null : +b.dataset.n; f.fases[b.dataset.k] = o; }
    stay(); return;
  }
  b.disabled = true;
  try{
    if(a === 'crear'){
      var rs = v('nf-r'), r = (rs === '__nuevo__' ? v('nf-r-n') : rs).trim(), fe = v('nf-f');
      if(!r || !fe){ toast('Pon el rival y la fecha.'); b.disabled = false; return; }
      var tid = b.dataset.t, id = tid + '_' + fe + '_' + Math.random().toString(36).slice(2, 6);
      var d = {equipo: tid, fecha: fe, hora: v('nf-h'), rival: r, local: v('nf-l') === '1', campo: v('nf-c').trim(), tipo: v('nf-t'), jornada: v('nf-j').trim(), dur: durPartido(team(tid)), creado: Date.now()};
      await S.db.doc('partidos/' + id).set(d);
      S.partidos[id] = Object.assign({id: id}, d);
      toast('Partido creado'); go({name: 'partido', id: id});
    } else if(a === 'guardar' || a === 'cerrar'){
      leerFicha();
      var p = S.view.pd, f2 = S.view.f, prev = fichaDe(p.id);
      if(!p.rival || !p.fecha){ toast('Falta el rival o la fecha.'); b.disabled = false; return; }
      var pd = Object.assign({}, p); delete pd.id; pd.actualizado = Date.now();
      await S.db.doc('partidos/' + p.id).set(pd);
      S.partidos[p.id] = Object.assign({id: p.id}, pd);
      var cerrar = a === 'cerrar' || (prev && prev.estado === 'cerrada');
      f2.partido = {rival: pd.rival, fecha: pd.fecha, hora: pd.hora || '', campo: pd.campo || '', tipo: pd.tipo || 'Liga', local: !!pd.local, jornada: pd.jornada || '', gf: pd.gf == null ? null : pd.gf, gc: pd.gc == null ? null : pd.gc};
      var fila = {club_id: CUENTA.club_id, partido_id: p.id, equipo: p.equipo, rival: rivalKey(p.rival), temporada: temporadaDe(p.fecha), fecha: p.fecha, data: f2,
        estado: cerrar ? 'cerrada' : 'borrador', autor: (prev && prev.autor) || ME.uid, autor_nombre: (prev && prev.autor_nombre) || (CUENTA.nombre || ''),
        cerrada_en: cerrar ? ((prev && prev.cerrada_en && a !== 'cerrar') ? prev.cerrada_en : new Date().toISOString()) : null, actualizado: new Date().toISOString()};
      var r1 = await SB.from('fichas_partido').upsert(fila);
      if(r1.error) throw r1.error;
      S.fichas[p.id] = fila;
      var txt = (S.view.apunte || '').trim();
      if(txt || S.apuntes[p.id]){
        var r2 = await SB.from('apuntes_privados').upsert({user_id: ME.uid, club_id: CUENTA.club_id, partido_id: p.id, texto: txt, actualizado: new Date().toISOString()});
        if(r2.error) throw r2.error;
        S.apuntes[p.id] = txt;
      }
      if(cerrar){ S.view.reabrir = false; S.view.f = null; toast(a === 'cerrar' ? 'Ficha cerrada. Coordinación ya la puede ver completa.' : 'Ficha guardada'); render(); window.scrollTo(0, 0); }
      else { toast('Borrador guardado'); stay(); }
    } else if(a === 'enviarCom'){
      var texto = v('fp-com').trim();
      if(texto.length < 2){ toast('Escribe el comentario.'); b.disabled = false; return; }
      var r3 = await SB.functions.invoke('comentar-ficha', {body: {club_id: CUENTA.club_id, partido_id: S.view.id, texto: texto}});
      if(r3.error) throw new Error((r3.data && r3.data.error) || 'no se ha podido enviar el correo');
      S.view.comentar = false; toast('Correo enviado al entrenador'); stay();
    }
  }catch(err){ toast('No se ha podido completar: ' + ((err && err.message) || '')); }
  b.disabled = false;
});
/* Enlace directo a una ficha (el del correo de coordinación): #ficha=<club>/<partido> */
function fichaDelEnlace(){ var m = /#ficha=([0-9a-f-]{36})\/([^&]+)/i.exec(location.hash || ''); return m ? {club: m[1], partido: decodeURIComponent(m[2])} : null; }
function abreFichaEnlace(){
  var l = fichaDelEnlace(); if(!l || !CUENTA || l.club !== CUENTA.club_id) return;
  history.replaceState(null, '', location.pathname + location.search);
  if(partidoDe(l.partido)) go({name: 'partido', id: l.partido});
  else toast('No encuentro esa ficha en este club.');
}

