'use strict';

/* ================= PARTIDOS: calendario y valoración de jugadores ================= */
S.partidos = {};
function durPartido(t){ var n = (t && t.n || '').toLowerCase(); return /cadete|juvenil/.test(n) ? 90 : /infantil/.test(n) ? 80 : /alev/.test(n) ? 60 : 50; }
function enCampo(t){ if(!t) return 7; if(t.mod === 'sala') return 5; return (t.e === 'per' || t.e === 'ren') ? 11 : 7; }
function partidosDe(tid){ return Object.keys(S.partidos).map(function(k){ return S.partidos[k]; }).filter(function(p){ return p.equipo === tid; }).sort(function(a, b){ return (a.fecha + (a.hora || '')).localeCompare(b.fecha + (b.hora || '')); }); }
function partidosSemana(tid, ini){ var fin = addDays(ini, 6); return partidosDe(tid).filter(function(p){ return p.fecha >= ini && p.fecha <= fin; }); }
function vsTxt(p){ var c = S.clubName || 'Nosotros'; return p.local ? c + ' vs ' + p.rival : p.rival + ' vs ' + c; }
function resTxt(p){ return (p.gf !== '' && p.gf != null && p.gc !== '' && p.gc != null) ? (p.gf + ' - ' + p.gc) : ''; }
function resPill(p){
  var r = resTxt(p); if(!r) return '<span class="pill">Sin resultado</span>';
  var gf = +p.gf, gc = +p.gc;
  return '<span class="pill ' + (gf > gc ? 'gana' : gf < gc ? 'pierde' : 'empata') + '">' + (gf > gc ? 'Victoria' : gf < gc ? 'Derrota' : 'Empate') + ' ' + esc(r) + '</span>';
}
function partidoItem(p){
  return '<li><button type="button" class="item" data-pt="abrir" data-id="' + esc(p.id) + '"><span class="date partido-d">' + fdate(p.fecha, 'day') + '<small>' + fdate(p.fecha, 'mon') + '</small></span>' +
    '<span><span class="iname">' + esc(DOW[pdate(p.fecha).getDay()]) + ' · Partido · ' + esc(vsTxt(p)) + '</span>' +
    '<span class="isub">' + [p.hora ? p.hora + ' h' : '', p.local ? 'En casa' : 'Fuera', p.campo, p.jornada ? 'Jornada ' + p.jornada : ''].filter(Boolean).map(esc).join(' · ') + '</span>' +
    '<span class="tags">' + resPill(p) + '</span></span><span aria-hidden="true">›</span></button></li>';
}
function vPartidosEquipo(t){
  if(!SB) return '';
  var sem = partidosSemana(t.id, S.week);
  var prox = partidosDe(t.id).filter(function(p){ return p.fecha > addDays(S.week, 6); })[0];
  var h = '';
  if(sem.length) h += '<div class="section-h"><h2>Partidos de la semana</h2><span>' + sem.length + '</span></div><ul class="list">' + sem.map(partidoItem).join('') + '</ul>';
  else if(prox) h += '<p class="note">Próximo partido: <b>' + esc(fdate(prox.fecha, 'short')) + '</b> ' + esc(prox.local ? 'contra ' + prox.rival + ' en casa' : 'en el campo de ' + prox.rival) + '.</p>';
  return h;
}
document.addEventListener('click', async function(e){
  var b = e.target.closest('[data-pt]'); if(!b || !SB) return;
  var a = b.dataset.pt;
  if(a === 'abrir'){ go({name: 'partido', id: b.dataset.id}); return; }
});

