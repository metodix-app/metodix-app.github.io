'use strict';

/* ================= CHULETA EN PDF ================= */
var jsPdfP = null;
function loadJsPdf(){
  if(window.jspdf) return Promise.resolve(window.jspdf);
  if(!jsPdfP) jsPdfP = new Promise(function(res, rej){
    var sc = document.createElement('script'); sc.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
    sc.onload = function(){ window.jspdf ? res(window.jspdf) : rej(new Error('jspdf')); };
    sc.onerror = function(){ jsPdfP = null; rej(new Error('jspdf')); };
    document.head.appendChild(sc);
  });
  return jsPdfP;
}
function toJpeg(src, isSvg){
  return new Promise(function(res){
    var url = src, made = false;
    if(isSvg){ url = URL.createObjectURL(new Blob([src], {type:'image/svg+xml'})); made = true; }
    var im = new Image();
    if(!isSvg && /^https?:/.test(url)) im.crossOrigin = 'anonymous';
    im.onload = function(){
      try{
        var w = im.naturalWidth || 900, hh = im.naturalHeight || 600;
        if(isSvg){ var sc = 1100 / w; w = 1100; hh = Math.round(hh * sc); }
        var c = document.createElement('canvas'); c.width = w; c.height = hh;
        var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, w, hh); g.drawImage(im, 0, 0, w, hh);
        res({data:c.toDataURL('image/jpeg', 0.82), w:w, h:hh});
      }catch(e){ res(null); }
      if(made) URL.revokeObjectURL(url);
    };
    im.onerror = function(){ if(made) URL.revokeObjectURL(url); res(null); };
    im.src = url;
  });
}
function diagImg(b){
  if(!b) return Promise.resolve(null);
  if(!b.d) return b.img ? toJpeg(b.img, false) : Promise.resolve(null);
  var m = diag(b.d, true).match(/<svg[\s\S]*<\/svg>/); if(!m) return Promise.resolve(null);
  var svg = m[0].replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="1100" height="' + Math.round(1100 * (b.d.h + 2 * (Math.max(b.d.w, b.d.h) * 0.05 + 1)) / (b.d.w + 2 * (Math.max(b.d.w, b.d.h) * 0.05 + 1))) + '" ');
  return toJpeg(svg, true);
}
function pdfTxt(t){ return String(t == null ? '' : t).replace(/[′’‘]/g, "'").replace(/[″“”]/g, '"').replace(/[–—]/g, '-').replace(/→/g, '->').replace(/…/g, '...').replace(/[^\x00-\xFF]/g, ''); }
async function chuletaPdf(s){
  var J = (await loadJsPdf()).jsPDF;
  var imgs = await Promise.all(s.tareas.map(function(x){ return x.slot === 'cal' ? null : diagImg(BYID[x.bid]); }));
  var ks = [1, 0.93, 0.86, 0.8, 0.75, 0.7, 0.66, 0.62], doc = null;
  for(var ki = 0; ki < ks.length; ki++){ doc = chuletaDoc(J, s, imgs, ks[ki]); if(doc.getNumberOfPages() <= 2 && doc.__obsOk) break; }
  return doc.output('arraybuffer');
}
/* Colores del club para los PDF: 0 = el oscuro (azul en el Cimadevilla), 1 = el de acento (dorado) */
function pdfColor(i){
  var c = getComputedStyle(document.documentElement).getPropertyValue(i ? '--gold' : '--navy').trim() || (i ? '#C9A227' : '#0E1B3D');
  var n = parseInt(c.replace('#', ''), 16); return isNaN(n) ? (i ? [201, 162, 39] : [14, 27, 61]) : [(n>>16)&255, (n>>8)&255, n&255];
}
function chuletaDoc(J, s, imgs, k){
  var doc = new J({unit:'mm', format:'a4'});
  var t = team(s.equipo), M = 12, W = 210, y = 0, NAVY = pdfColor(0), GOLD = pdfColor(1), MUT = [74, 86, 118];
  function font(sz, st, col){ doc.setFont('helvetica', st || 'normal'); doc.setFontSize(sz * (sz >= 12 ? 1 : k)); doc.setTextColor.apply(doc, col || [20, 24, 40]); }
  function lh(sz){ return sz * k * 0.42; }
  function newPage(){ doc.addPage(); y = 14; }
  function ensure(hh){ if(y + hh > 284){ newPage(); return true; } return false; }
  function write(txt, x, w, sz, st, col){ font(sz, st, col); var L = doc.splitTextToSize(pdfTxt(txt), w); L.forEach(function(l){ ensure(lh(sz)); doc.text(l, x, y + lh(sz) * 0.8); y += lh(sz); }); return L.length; }
  function label(txt, x, w){ write(txt.toUpperCase(), x, w, 7.5, 'bold', MUT); y += 0.3; }
  // cabecera
  doc.setFillColor.apply(doc, NAVY); doc.rect(0, 0, W, 27, 'F'); doc.setFillColor.apply(doc, GOLD); doc.rect(0, 27, W, 1.4, 'F');
  font(16, 'bold', [255, 255, 255]); doc.text(pdfTxt(t.n + ' · ' + fdate(s.fecha)), M, 11);
  font(9.5, 'normal', [225, 228, 236]);
  doc.text(pdfTxt([t.hora ? t.hora.replace('-', ' a ') : '', t.lugar, TIPOS[s.tipo || 'media'], s.tareas.reduce(function(a, x){ return a + (+x.dur || 0); }, 0) + ' minutos'].filter(Boolean).join('  ·  ')), M, 17.5);
  doc.text(pdfTxt('Mesociclo ' + s.meso + ' · ' + PR[s.pr] + (s.prTarea && s.prTarea !== s.pr ? ' (tarea principal: ' + PR[s.prTarea] + ')' : '')), M, 22.5);
  font(8, 'bold', GOLD); doc.text(pdfTxt((S.clubName || '').toUpperCase()), W - M, 11, {align:'right'});
  y = 33;
  // objetivos y asistencia
  var col = (W - 2 * M - 6) / 2, y0 = y, yA, yB;
  label('Objetivos de la sesión', M, col); (s.objs || []).forEach(function(o, i){ write((i + 1) + '. ' + o, M, col, 9); }); yA = y;
  y = y0; label('Asistencia', M + col + 6, col);
  var pres = asistentes(s), aus = plantilla(s.equipo).filter(function(j){ return (s.asis || {})[j.id]; }), ng = pres.filter(function(j){ return j.pt; }).length;
  write(pres.length - ng + ' de campo y ' + ng + ' portero' + (ng === 1 ? '' : 's') + '.', M + col + 6, col, 9, 'bold');
  write(aus.length ? 'Ausentes: ' + aus.map(function(j){ return nombreCorto(j); }).join(', ') + '.' : 'Sin ausencias.', M + col + 6, col, 9);
  if((s.extra || []).length) write('De otro equipo: ' + s.extra.map(nombreCorto).join(', ') + '.', M + col + 6, col, 9);
  yB = y; y = Math.max(yA, yB) + 3;
  // tareas
  s.tareas.forEach(function(x, i){
    var im = imgs[i], dw = 64 * k, dh = im ? dw * im.h / im.w : 0;
    if(ensure(Math.min(60, Math.max(dh, 24) + 10))){}
    var bh = 7.5 * k; doc.setFillColor(243, 244, 247); doc.rect(M, y, W - 2 * M, bh, 'F'); doc.setFillColor.apply(doc, GOLD); doc.rect(M, y, 1.4, bh, 'F');
    font(10.5, 'bold', NAVY); doc.text(pdfTxt((i + 1) + '. ' + x.nombre), M + 4, y + bh * 0.69, {maxWidth: W - 2 * M - 50});
    font(8, 'bold', MUT); doc.text(pdfTxt(slotName(x.slot).split(' · ')[0] + ' · ' + x.dur + ' min'), W - M - 2, y + bh * 0.68, {align:'right'});
    y += bh + 2.5 * k;
    var top = y, pg0 = doc.getNumberOfPages(), xt = im ? M + dw + 5 : M, wt = W - M - xt;
    if(im){ doc.addImage(im.data, 'JPEG', M, y, dw, dh); }
    var bx = BYID[x.bid], blocks = [['Objetivo', x.obj], ['Tiempo', x.carga], ['Espacio', x.esp || (bx && bx.esp) || ''], ['Desarrollo', x.org]].concat(repasoF11(s, x) ? [['Repaso del partido', 'Mientras hacen los ejercicios, el entrenador repasa dos o tres situaciones del partido con preguntas al grupo; al terminar, cada jugador dice su esfuerzo de 0 a 10.']] : []).concat([ ['Consignas', x.cons]]);
    blocks.forEach(function(bk){ if(!bk[1]) return; label(bk[0], xt, wt); write(bk[1], xt, wt, 8.6); y += k; });
    var pg = progresion(x, s);
    if(pg){ label('Progresión por series', xt, wt); pg.forEach(function(p){ write(p.lab + ': ' + p.txt, xt, wt, 8.6); }); y += 1; }
    var pl = planTarea(s, x);
    if(pl && plantilla(s.equipo).length){
      if(im && doc.getNumberOfPages() === pg0 && y < top + dh + 2) y = top + dh + 2;
      var gcols = Math.min(4, pl.grupos.length) || 1, gw = (W - 2 * M - (gcols - 1) * 3) / gcols;
      font(8); var est = 0;
      for(var r0 = 0; r0 < pl.grupos.length; r0 += gcols){ var mx = 0; pl.grupos.slice(r0, r0 + gcols).forEach(function(g){ mx = Math.max(mx, 1 + doc.splitTextToSize(pdfTxt(g[1].map(nombreCorto).join(', ')), gw).length); }); est += mx * lh(8) + 1.5; }
      font(8, 'italic'); pl.notas.forEach(function(n){ est += doc.splitTextToSize(pdfTxt(n), W - 2 * M).length * lh(8); });
      ensure(est + 6);
      label('Hoy: ' + pl.hoy, M, W - 2 * M);
      pl.notas.forEach(function(n){ write(n, M, W - 2 * M, 8, 'italic', MUT); });
      var gy = y, maxY = y;
      pl.grupos.forEach(function(g, gi){
        var c = gi % gcols; if(c === 0 && gi > 0){ y = maxY + 1.5; gy = y; }
        y = gy; var gx = M + c * (gw + 3);
        write(g[0] + ' (' + g[1].length + ')', gx, gw, 8, 'bold', NAVY);
        write(g[1].map(nombreCorto).join(', '), gx, gw, 8);
        maxY = Math.max(maxY, y);
      });
      y = maxY;
    }
    if(im && doc.getNumberOfPages() === pg0 && y < top + dh) y = top + dh;
    y += 4 * k;
  });
  // observaciones
  var oh = 22; doc.__obsOk = true;
  if(y + 6 + oh > 284){ if(doc.getNumberOfPages() < 2) newPage(); else doc.__obsOk = false; }
  if(doc.__obsOk){
    label('Observaciones del entrenador (se puede escribir en el PDF)', M, W - 2 * M);
    var hh = Math.max(oh, Math.min(70, 284 - y - 2));
    doc.setDrawColor(194, 199, 208); doc.setFillColor(250, 250, 252); doc.rect(M, y + 1, W - 2 * M, hh, 'FD');
    var tf = new window.jspdf.AcroFormTextField(); tf.fieldName = 'observaciones'; tf.multiline = true; tf.fontSize = 9;
    tf.Rect = [M + 1, y + 2, W - 2 * M - 2, hh - 2]; tf.value = pdfTxt(s.obs || ''); doc.addField(tf);
    y += hh + 2;
  }
  var n = doc.getNumberOfPages();
  for(var p = 1; p <= n; p++){ doc.setPage(p); font(7.5, 'normal', MUT); doc.text(pdfTxt((S.clubName || 'Metodix') + ' · Sesiones · ' + t.n + ' · ' + fdate(s.fecha, 'short')), M, 292); doc.text(p + ' / ' + n, W - M, 292, {align:'right'}); }
  return doc;
}

