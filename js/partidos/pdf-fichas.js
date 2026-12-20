'use strict';

/* ---------- PDF de fichas (con los apuntes de quien descarga) ---------- */
function rgb(hex, def){ var n = parseInt(String(hex || def).slice(1), 16); return isNaN(n) ? rgb(def, '#000000') : [(n>>16)&255, (n>>8)&255, n&255]; }
function pdfLimpio(t){ return String(t == null ? '' : t).replace(/[′’‘]/g, "'").replace(/[“”«»]/g, '"').replace(/→/g, '->').replace(/[–—]/g, '-').replace(/…/g, '...').replace(/[^\x00-\xFF]/g, ''); }
async function fichasPdf(lista){
  var J = (await loadJsPdf()).jsPDF, doc = new J({unit: 'mm', format: 'a4'});
  var c1 = rgb(CUENTA && CUENTA.color1, '#0E1B3D'), c2 = rgb(CUENTA && CUENTA.color2, '#C9A227'), oscuro1 = (0.299*c1[0] + 0.587*c1[1] + 0.114*c1[2]) < 150;
  var NAV = oscuro1 ? c1 : [30, 30, 30], M = 14, W = 182, y = 0;
  function nueva(){ doc.addPage(); y = 16; }
  function hueco(h){ if(y + h > 282){ nueva(); } }
  function txt(t, sz, st, col, ind){ doc.setFont('helvetica', st || 'normal'); doc.setFontSize(sz); doc.setTextColor.apply(doc, col || [25, 25, 30]);
    var ls = doc.splitTextToSize(pdfLimpio(t), W - (ind || 0)); ls.forEach(function(l){ hueco(sz * 0.45); doc.text(l, M + (ind || 0), y); y += sz * 0.45; }); }
  function titulo(t){ y += 3; hueco(10); doc.setFillColor.apply(doc, c2); doc.rect(M, y - 4, 2, 6, 'F'); txt(t.toUpperCase(), 11, 'bold', NAV, 4); y += 1; }
  lista.forEach(function(f, i){
    if(i) doc.addPage(); y = 0;
    var p = partidoDe(f.partido_id) || {}, d = f.data || {};
    doc.setFillColor.apply(doc, NAV); doc.rect(0, 0, 210, 26, 'F'); doc.setFillColor.apply(doc, c2); doc.rect(0, 26, 210, 2, 'F');
    y = 10; txt(((p.jornada ? 'Jornada ' + p.jornada + ' · ' : '') + (d.idaVuelta ? d.idaVuelta + ' · ' : '') + (S.clubName || '')).trim(), 9, 'bold', c2);
    y = 19; txt(vsTxt(p) + (resTxt(p) ? '   ' + resTxt(p) : ''), 16, 'bold', [255, 255, 255]); y = 36;
    txt([fdate(p.fecha, 'short'), p.hora, p.campo, p.tipo || 'Liga', p.local ? 'Local' : 'Visitante', 'Ficha de ' + (f.autor_nombre || '')].filter(Boolean).join(' · '), 9, 'normal', [90, 90, 100]);
    titulo('Sistemas de juego'); txt('Inicial ' + (S.clubName || 'nuestro') + ': ' + (d.sisPropio || '-') + '    Inicial rival: ' + (d.sisRival || '-'), 10);
    (d.cambios || []).forEach(function(c){ txt('- ' + (c.eq === 'rival' ? 'Rival' : 'Propio') + ', min. ' + (c.min || '?') + (c.marcador ? ' (' + c.marcador + ')' : '') + ': ' + (c.de || '?') + ' -> ' + (c.a || '?') + (c.motivo ? '. ' + c.motivo : ''), 10, 'normal', null, 3); });
    titulo('Goles'); if(!(d.goles || []).length) txt('Sin goles anotados.', 10);
    (d.goles || []).forEach(function(g){ txt('- ' + (g.min ? g.min + "' " : '') + (g.lado === 'contra' ? 'En contra' : 'A favor') + ' · ' + (faseNom(g.origen) || 'Sin origen') + (g.desc ? ': ' + g.desc : ''), 10, 'normal', null, 3); });
    titulo('Valoración de nuestro equipo');
    FASES.forEach(function(x){ var o = (d.fases || {})[x[0]] || {}; txt(x[1] + ': ' + (o.n || '-') + '/5' + (o.t ? '. ' + o.t : ''), 10); y += 0.6; });
    titulo('Valoración del rival'); txt(d.rivalTxt || '-', 10);
    titulo('Jugadores del rival');
    [['mas', 'Más daño'], ['menos', 'Menos daño']].forEach(function(l){ (d[l[0]] || []).forEach(function(j){ txt('- ' + l[1] + ': ' + (j.dorsal ? 'n.º ' + j.dorsal : '') + (j.pos ? ', ' + j.pos : '') + (j.txt ? '. ' + j.txt : ''), 10, 'normal', null, 3); }); });
    if(!(d.mas || []).length && !(d.menos || []).length) txt('Sin jugadores anotados.', 10);
    if(S.apuntes[f.partido_id]){ titulo('Mis apuntes privados'); txt(S.apuntes[f.partido_id], 10); }
  });
  return doc.output('arraybuffer');
}
async function descargaPdf(lista, nombre){
  var buf = await fichasPdf(lista); window.__lastPdf = buf.slice(0);
  if(S.dl) await S.dl.save({filename: nombre, data: new Blob([buf], {type: 'application/pdf'})});
}
document.addEventListener('click', async function(e){
  var b = e.target.closest('[data-bj]'); if(!b || !SB) return;
  var a = b.dataset.bj;
  if(a === 'abrir'){ go({name: 'darBaja', u: b.dataset.u, modo: '30dias'}); return; }
  if(a === 'modo'){ S.view.modo = b.dataset.v; S.view.seguro = false; stay(); return; }
  b.disabled = true;
  try{
    if(a === 'confirmar'){
      var modo = S.view.modo || '30dias';
      if(modo === 'definitiva' && !S.view.seguro){ S.view.seguro = true; stay(); return; }
      var nom = who(S.view.u), u = S.view.u;
      var r = await SB.rpc('dar_baja_entrenador', {c: CUENTA.club_id, u: u, modo: modo});
      if(r.error) throw r.error;
      delete S.asig[u];
      var aviso = '';
      if(modo === '30dias'){
        var r2 = await SB.functions.invoke('aviso-baja', {body: {club_id: CUENTA.club_id, user_id: u}});
        if(r2.error) aviso = ' No se ha podido enviar el correo: avísale tú.';
      }
      await cargaBajas();
      toast((modo === 'definitiva' ? nom + ' ya no tiene acceso. Sus fichas se quedan en el club.' : nom + ' tiene 30 días para descargar sus fichas.') + aviso);
      go({name: 'home'});
    } else if(a === 'pdf' || a === 'pdfTodo'){
      var l = a === 'pdf' ? [S.fichas[b.dataset.id]] : misFichas();
      var sueltos = Object.keys(S.apuntes).filter(function(k){ return S.apuntes[k] && !S.fichas[k]; });
      if(a === 'pdfTodo') sueltos.forEach(function(k){ l.push({partido_id: k, data: {}, autor_nombre: CUENTA.nombre || ''}); });
      await descargaPdf(l.filter(Boolean), a === 'pdf' ? 'Ficha_' + b.dataset.id + '.pdf' : 'Mis_fichas_' + (S.clubName || 'club').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9]+/g, '_') + '.pdf');
      toast('PDF descargado');
    }
  }catch(err){ toast(err && err.message === 'jspdf' ? 'No se ha podido cargar el generador de PDF. Revisa la conexión.' : 'No se ha podido completar: ' + ((err && err.message) || '')); }
  b.disabled = false;
});

