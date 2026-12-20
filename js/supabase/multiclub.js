'use strict';

/* ================= MULTICLUB: configuración del club y banco desde Supabase ================= */
S.ejRevision = []; S.clubes = []; S.aprops = []; S.adminOk = false;
async function firmaImgs(rows){
  var need = {};
  rows.forEach(function(r){ var d = r.data; if(r.club_id && d && d.img && /^img\//.test(d.img)) (need[r.club_id + '/' + d.img.slice(4)] = need[r.club_id + '/' + d.img.slice(4)] || []).push(d); });
  var ks = Object.keys(need); if(!ks.length) return;
  for(var i = 0; i < ks.length; i += 500){
    try{
      var r = await SB.storage.from('ejercicios').createSignedUrls(ks.slice(i, i + 500), 604800);
      (r.data || []).forEach(function(x){ if(x.signedUrl && need[x.path]) need[x.path].forEach(function(d){ d.img = x.signedUrl; }); });
    }catch(e){}
  }
}
function rehaceBanco(rows){
  var vis = rows.filter(function(r){ return r.estado === 'publicado' && (!r.club_id || r.club_id === CUENTA.club_id); });
  S.ejRevision = rows.filter(function(r){ return r.estado === 'revision'; });
  function grupo(g){ return vis.filter(function(r){ return r.grupo === g; }).map(function(r){ return r.data; }); }
  BANK = vis.map(function(r){ var d = r.data; if(r.club_id) d.soloClub = 1; return d; });
  DRIVE = grupo('drive'); MF = grupo('mf'); SALA = grupo('sala'); F11 = grupo('f11');
  BANK.forEach(function(b){ b.mod = modOf(b); });
  BYID = {}; BANK.forEach(function(b){ BYID[b.id] = b; });
}
async function cargaClub(){
  var r1 = await SB.from('docs').select('data').eq('club_id', CUENTA.club_id).eq('path', 'config/club').maybeSingle();
  var r2 = await SB.from('config_general').select('data').eq('id', 'general').maybeSingle();
  var cfg = (r1.data && r1.data.data) || {}, gen = (r2.data && r2.data.data) || {};
  TEAMS = (cfg.teams && cfg.teams.length) ? cfg.teams : (gen.teams || []);
  MESOS = (cfg.mesos && cfg.mesos.length) ? cfg.mesos : [];
  S.cfgClub = cfg; S.mesosGen = gen.mesos || [];
  var rows = [], from = 0;
  for(;;){
    var r = await SB.from('ejercicios').select('id,club_id,grupo,orden,estado,propuesta,data').order('orden').order('created_at').range(from, from + 999);
    if(r.error) break;
    rows = rows.concat(r.data || []);
    if((r.data || []).length < 1000) break;
    from += 1000;
  }
  await firmaImgs(rows);
  rehaceBanco(rows);
  try{ var r0 = localStorage.getItem(LS + '-rol'); if(r0 && (r0 === 'coord' || (r0 === 'admin' && CUENTA.admin) || TEAMS.some(function(t){ return t.id === r0; }))) S.role = r0; }catch(e){}
}

