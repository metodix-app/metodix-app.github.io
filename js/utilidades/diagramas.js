'use strict';

/* ================= DIAGRAMAS ================= */
var COL = {a:'#0E1B3D', b:'#B3261E', c:'#F2C14E', p:'#111418', e:'#ECEEF2'};
function diag(d, small){
  var w = d.w, h = d.h, padm = Math.max(w,h)*0.05 + 1, r = Math.max(0.55, Math.max(w,h)/38);
  var vb = [-padm, -padm, w+2*padm, h+2*padm].map(function(x){ return +x.toFixed(2); }).join(' ');
  var sw = r*0.2, o = [];
  var id = 'm' + Math.random().toString(36).slice(2,7);
  o.push('<defs><marker id="'+id+'w" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#fff"/></marker><marker id="'+id+'g" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#F2C14E"/></marker></defs>');
  o.push('<rect x="'+(-padm)+'" y="'+(-padm)+'" width="'+(w+2*padm)+'" height="'+(h+2*padm)+'" fill="#E3E8EC" style="fill:var(--diag-marco,#E3E8EC)"/>');
  o.push('<rect x="0" y="0" width="'+w+'" height="'+h+'" fill="#3E7A4D" stroke="rgba(255,255,255,.85)" stroke-width="'+(sw*0.9)+'"/>');
  if(d.m === 'v') o.push('<line x1="'+(w/2)+'" y1="0" x2="'+(w/2)+'" y2="'+h+'" stroke="rgba(255,255,255,.7)" stroke-width="'+(sw*0.8)+'"/><circle cx="'+(w/2)+'" cy="'+(h/2)+'" r="'+(Math.min(w,h)*0.12)+'" fill="none" stroke="rgba(255,255,255,.7)" stroke-width="'+(sw*0.8)+'"/>');
  (d.z||[]).forEach(function(z){
    o.push('<rect x="'+z[0]+'" y="'+z[1]+'" width="'+z[2]+'" height="'+z[3]+'" fill="rgba(255,255,255,.07)" stroke="rgba(255,255,255,.75)" stroke-width="'+(sw*0.7)+'" stroke-dasharray="'+(r*0.7)+' '+(r*0.5)+'"/>');
    if(z[4]) o.push('<text x="'+(z[0]+r*0.5)+'" y="'+(z[1]+r*1.3)+'" font-size="'+(r*1.05)+'" fill="rgba(255,255,255,.85)" font-family="Barlow Condensed, Arial Narrow, sans-serif" font-weight="600">'+esc(z[4])+'</text>');
  });
  (d.ld||[]).forEach(function(l){
    o.push('<rect x="'+l[0]+'" y="'+l[1]+'" width="'+l[2]+'" height="'+l[3]+'" fill="none" stroke="#F2C14E" stroke-width="'+(sw*0.7)+'"/>');
    for(var x = l[0]+0.8; x < l[0]+l[2]; x += 0.8) o.push('<line x1="'+x.toFixed(2)+'" y1="'+l[1]+'" x2="'+x.toFixed(2)+'" y2="'+(l[1]+l[3])+'" stroke="#F2C14E" stroke-width="'+(sw*0.5)+'"/>');
  });
  (d.ar||[]).forEach(function(a){ o.push('<circle cx="'+a[0]+'" cy="'+a[1]+'" r="'+(r*0.75)+'" fill="none" stroke="#F2C14E" stroke-width="'+(sw*0.8)+'"/>'); });
  (d.g||[]).forEach(function(g){
    var dep = g[4] ? r*0.7 : r*1.1, x, y, gw, gh;
    if(g[3] === 'h'){ gw = g[2]; gh = dep; x = g[0]-gw/2; y = g[1] === 0 ? -gh : g[1]; if(g[1] > 0 && g[1] < h) y = g[1]-gh/2; }
    else { gw = dep; gh = g[2]; y = g[1]-gh/2; x = g[0] === 0 ? -gw : g[0]; if(g[0] > 0 && g[0] < w) x = g[0]-gw/2; }
    o.push('<rect x="'+x.toFixed(2)+'" y="'+y.toFixed(2)+'" width="'+gw.toFixed(2)+'" height="'+gh.toFixed(2)+'" fill="rgba(255,255,255,.25)" stroke="#fff" stroke-width="'+(sw*0.9)+'"/>');
  });
  (d.k||[]).forEach(function(k){ var s = r*0.55; o.push('<path d="M'+k[0]+' '+(k[1]-s)+'L'+(k[0]+s*0.9)+' '+(k[1]+s*0.6)+'L'+(k[0]-s*0.9)+' '+(k[1]+s*0.6)+'Z" fill="#F28C28" stroke="#fff" stroke-width="'+(sw*0.3)+'"/>'); });
  (d.f||[]).forEach(function(f){
    var x1 = f[1], y1 = f[2], x2 = f[3], y2 = f[4];
    if(f[0] === 'c'){
      var dx = x2-x1, dy = y2-y1, L = Math.sqrt(dx*dx+dy*dy), n = Math.max(3, Math.round(L/(r*1.3))), ux = dx/L, uy = dy/L, px = -uy, py = ux, pts = [x1+' '+y1];
      for(var i = 1; i < n; i++){ var t = i/n, a = (i%2 ? 1 : -1)*r*0.45; pts.push((x1+dx*t+px*a).toFixed(2)+' '+(y1+dy*t+py*a).toFixed(2)); }
      pts.push(x2+' '+y2);
      o.push('<polyline points="'+pts.join(' ')+'" fill="none" stroke="#F2C14E" stroke-width="'+sw+'" stroke-linejoin="round" marker-end="url(#'+id+'g)"/>');
    } else {
      o.push('<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="#fff" stroke-width="'+sw+'"'+(f[0] === 'm' ? ' stroke-dasharray="'+(r*0.6)+' '+(r*0.45)+'"' : '')+' marker-end="url(#'+id+'w)"/>');
    }
  });
  (d.p||[]).forEach(function(p){
    var t = p[0], x = p[1], y = p[2], l = p[3] || '', fill = COL[t];
    var stroke = t === 'p' ? '#F2C14E' : (t === 'c' || t === 'e' ? '#0E1B3D' : '#fff');
    o.push('<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+(sw*0.8)+'"/>');
    if(l) o.push('<text x="'+x+'" y="'+(y+r*0.42)+'" text-anchor="middle" font-size="'+(r*1.15)+'" font-weight="700" font-family="Barlow Condensed, Arial Narrow, sans-serif" fill="'+(t === 'c' || t === 'e' ? '#0E1B3D' : '#fff')+'">'+esc(l)+'</text>');
    if(p[4]) o.push('<circle cx="'+(x+r*0.95)+'" cy="'+(y+r*0.85)+'" r="'+(r*0.45)+'" fill="#fff" stroke="#111" stroke-width="'+(sw*0.4)+'"/>');
  });
  var used = {}; (d.p||[]).forEach(function(p){ used[p[0]] = 1; if(p[4]) used.bal = 1; }); (d.f||[]).forEach(function(f){ used['f'+f[0]] = 1; }); if((d.k||[]).length) used.k = 1;
  var lg = leyendaItems(used);
  return '<div class="diag"><svg viewBox="'+vb+'" role="img" aria-label="Diagrama del ejercicio, espacio de '+w+' por '+h+' metros">'+o.join('')+'</svg>'+(small ? '' : '<div class="legend">'+lg+'<span class="med">'+w+' × '+h+' m</span></div>')+'</div>';
}

var LG_SVG = {
  fp:'<svg viewBox="0 0 26 10" width="26" height="10"><line x1="1" y1="5" x2="20" y2="5" stroke="#fff" stroke-width="1.8"/><path d="M19 1.5L25 5L19 8.5z" fill="#fff"/></svg>',
  fm:'<svg viewBox="0 0 26 10" width="26" height="10"><line x1="1" y1="5" x2="20" y2="5" stroke="#fff" stroke-width="1.8" stroke-dasharray="3 2.5"/><path d="M19 1.5L25 5L19 8.5z" fill="#fff"/></svg>',
  fc:'<svg viewBox="0 0 26 10" width="26" height="10"><polyline points="1,5 4,2 7,8 10,2 13,8 16,2 19,5" fill="none" stroke="#F2C14E" stroke-width="1.6" stroke-linejoin="round"/><path d="M19 1.5L25 5L19 8.5z" fill="#F2C14E"/></svg>',
  k:'<svg class="s" viewBox="0 0 12 12" width="12" height="12"><path d="M6 1L11 10H1z" fill="#F28C28" stroke="#fff" stroke-width=".6"/></svg>',
  bal:'<svg class="s" viewBox="0 0 12 12" width="12" height="12"><circle cx="6" cy="6" r="4" fill="#fff" stroke="#111" stroke-width="1"/></svg>'
};
function leyendaItems(used){
  var all = !used; used = used || {};
  function it(ic, t){ return '<span><em class="ic">' + ic + '</em>' + t + '</span>'; }
  function dot(c, extra){ return '<i style="background:' + c + (extra || '') + '"></i>'; }
  var lin = [it(LG_SVG.fp, 'Pase'), it(LG_SVG.fm, 'Movimiento sin balón'), it(LG_SVG.fc, 'Conducción')], ot = [];
  if(all || used.a) ot.push(it(dot(COL.a, ';border:1.5px solid #fff'), used.b || all ? 'Equipo' : 'Jugador'));
  if(all || used.b) ot.push(it(dot(COL.b), 'Rival'));
  if(all || used.c) ot.push(it(dot(COL.c), 'Comodín'));
  if(all || used.p) ot.push(it(dot(COL.p, ';border:1.5px solid #F2C14E'), 'Portero'));
  if(used.e) ot.push(it(dot(COL.e), 'Entrenador'));
  if(all || used.k) ot.push(it(LG_SVG.k, 'Cono, pica o maniquí'));
  if(all || used.bal) ot.push(it(LG_SVG.bal, 'Balón'));
  return '<div class="lg-c">' + lin.join('') + '</div><div class="lg-c lg-o">' + ot.join('') + '</div>';
}
function leyenda(){ return '<div class="legend legend-bank" aria-label="Leyenda de los diagramas">' + leyendaItems(null) + '</div>'; }

