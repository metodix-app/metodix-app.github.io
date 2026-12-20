'use strict';

async function init(){
  var db = null, u = null;
  if(window.claude && typeof window.claude.use === 'function'){
    temaClub('#0E1B3D', '#C9A227');
    try{
      var r = await Promise.all([window.claude.use('db'), window.claude.use('downloads'), window.claude.use('user')]);
      db = r[0]; S.dl = r[1]; u = r[2]; S.user = u;
      if(u){
        try{ ME.owner = !!(await u.isOwner()); }catch(e){}
        try{ ME.uid = await u.id(); }catch(e){}
        try{ if((await u.can('data.write')) === false) S.readOnly = true; }catch(e){}
      }
    }catch(e){}
  }
  else {
    var x = await sbInit(); if(!x) return;
    await cargaClub();
    x.db.collection('partidos').onSnapshot(function(snap){ var m = {}; snap.docs.forEach(function(d){ m[d.id] = Object.assign({id: d.id}, d.data()); }); S.partidos = m; if(fichaDelEnlace()) abreFichaEnlace(); else if(S.ready && S.view.name !== 'partido') softRender(); });
    if(CUENTA.admin) setTimeout(cargaAdmin, 1500);
    db = x.db; S.dl = x.dl; u = x.u; S.user = u;
    ME.owner = !!(await u.isOwner()); ME.uid = await u.id();
    if(ME.owner) setTimeout(cargaInv, 2500);
    cargaFichas(); miraMiBaja(); if(ME.owner) setTimeout(cargaBajas, 2000);
    setTimeout(cargaProps, 1800);
  }
  if(!db){ ME.owner = true; loadLocal(); S.ready = true; ajustaTodas(); render(); return; }
  S.db = db;
  var timer = setTimeout(function(){ if(!S.ready){ S.ready = true; render(); } }, 10000);
  var got = {ses:false, asig:false};
  function ready(k){ got[k] = true; if(!S.ready && got.ses && got.asig){ S.ready = true; clearTimeout(timer); if(S.role && !roleOk(S.role)) S.role = null; if(!S.role && !ME.owner && ME.teams.length === 1) S.role = ME.teams[0]; render(); } else if(S.ready) softRender(); }
  function watchSes(p){
    if(SUBS[p]) return;
    SUBS[p] = db.collection(p).onSnapshot(function(snap){
      var m = {}; snap.docs.forEach(function(d){ m[d.id] = Object.assign({}, d.data(), {id:d.id}); });
      S.sesBy[p] = m; mergeSessions(); ready('ses'); setTimeout(ajustaTodas, 600);
    }, function(){ ready('ses'); });
  }
  function watchPlant(uid){
    var p = 'cuentas/' + uid + '/plantillas';
    if(SUBS[p]) return;
    SUBS[p] = db.collection(p).onSnapshot(function(snap){
      var m = {}; snap.docs.forEach(function(d){ m[d.id] = d.data(); }); S.pCoach[uid] = m; recomputePlant(); if(S.ready) softRender();
    }, function(){});
  }
  db.doc('config/equipos').onSnapshot(function(snap){ S.config = snap.exists ? (snap.data() || {}) : {}; if(S.ready) softRender(); }, function(){});
  db.doc('config/asignaciones').onSnapshot(function(snap){
    var d = snap.exists ? (snap.data() || {}) : {}; S.asig = d.entrenadores || {};
    ME.teams = ME.uid ? (S.asig[ME.uid] || []) : [];
    if(ME.owner){ Object.keys(S.asig).forEach(function(c){ watchSes(sesCol(c)); watchPlant(c); evWatch('cuentas/' + c + '/evaluaciones'); }); askNames(Object.keys(S.asig)); }
    else if(S.ready && S.role && !roleOk(S.role)) S.role = null;
    if(!ME.owner && S.ready && !S.role && ME.teams.length === 1) S.role = ME.teams[0];
    mergeSessions(); ready('asig');
  }, function(){ ready('asig'); });
  if(ME.owner){
    watchSes('sesiones'); evWatch('privado/evaluaciones');
    db.doc('privado/plantillas').onSnapshot(function(snap){ S.pMaster = snap.exists ? (snap.data() || {}) : {}; recomputePlant(); if(S.ready) softRender(); }, function(){});
    db.collection('solicitudes').onSnapshot(function(snap){ var m = {}; snap.docs.forEach(function(d){ m[d.id] = d.data(); }); S.sol = m; askNames(Object.keys(m)); if(S.ready) softRender(); }, function(){});
  } else if(ME.uid){
    watchSes(sesCol(ME.uid)); watchPlant(ME.uid); evWatch('cuentas/' + ME.uid + '/evaluaciones');
    db.doc('solicitudes/' + ME.uid).onSnapshot(function(snap){ ME.solMine = snap.exists ? snap.data() : null; if(S.ready) softRender(); }, function(){});
  } else { got.ses = true; }
}
var SUBS = {};
async function askNames(ids){
  if(!S.user || !S.user.profiles) return;
  ids = ids.filter(function(i){ return !(i in S.names); }); if(!ids.length) return;
  try{ var ps = await S.user.profiles(ids) || {}; ids.forEach(function(i){ S.names[i] = (ps[i] && ps[i].name) || ''; }); if(S.ready) softRender(); }catch(e){}
}
function who(uid){ return S.names[uid] || 'Entrenador sin nombre (' + String(uid).slice(-5) + ')'; }


