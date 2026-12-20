'use strict';

/* ================= CONEXIÓN CON SUPABASE (web propia) =================
   Cuando la plataforma NO se abre dentro de Claude, los datos se guardan en Supabase.
   Este bloque imita la base de datos de Claude (doc/collection/onSnapshot/set/delete)
   para que el resto del programa funcione igual. Los permisos los decide Supabase
   (ver supabase/esquema.sql): cada entrenador solo ve lo suyo y coordinación lo ve todo. */
var SB_URL = 'https://rnbqhzoxmvavktleiblc.supabase.co';
var SB_KEY = 'sb_publishable_ZSof4H6DRxPIhFRZIGQnbA_YuK281gm';
var SB = null, CUENTA = null;

function sbDb(sb, club){
  var cache = {}, colL = [], docL = [];
  function parent(p){ return p.slice(0, p.lastIndexOf('/')); }
  function last(p){ return p.slice(p.lastIndexOf('/') + 1); }
  function fireDoc(l){ var d = cache[l.p]; l.cb({exists: d !== undefined, data: function(){ return d; }}); }
  function fireCol(l){
    var docs = Object.keys(cache).filter(function(k){ return parent(k) === l.p; })
      .map(function(k){ return {id: last(k), data: function(){ return cache[k]; }}; });
    l.cb({docs: docs});
  }
  function emit(p){
    docL.forEach(function(l){ if(l.p === p) fireDoc(l); });
    colL.forEach(function(l){ if(parent(p) === l.p) fireCol(l); });
  }
  var loaded = (async function(){
    var from = 0;
    for(;;){
      var r = await sb.from('docs').select('path,data').eq('club_id', club).range(from, from + 999);
      if(r.error) throw r.error;
      r.data.forEach(function(x){ cache[x.path] = x.data; });
      if(r.data.length < 1000) break;
      from += 1000;
    }
  })();
  sb.channel('docs-' + club)
    .on('postgres_changes', {event: '*', schema: 'public', table: 'docs', filter: 'club_id=eq.' + club}, function(ev){
      if(ev.eventType === 'DELETE'){ var p = ev.old && ev.old.path; if(p && p in cache){ delete cache[p]; emit(p); } }
      else if(ev.new && ev.new.path){ cache[ev.new.path] = ev.new.data; emit(ev.new.path); }
    })
    .subscribe();
  function listen(list, l, fire){
    list.push(l);
    loaded.then(function(){ fire(l); }, function(e){ if(l.err) l.err(e); });
    return function(){ var i = list.indexOf(l); if(i >= 0) list.splice(i, 1); };
  }
  async function put(p, d){
    var r = await sb.from('docs').upsert({club_id: club, path: p, data: d, updated_at: new Date().toISOString()});
    if(r.error) throw r.error;
    cache[p] = d; emit(p);
  }
  async function del(p){
    var r = await sb.from('docs').delete().eq('club_id', club).eq('path', p);
    if(r.error) throw r.error;
    delete cache[p]; emit(p);
  }
  function doc(p){
    return {
      onSnapshot: function(cb, err){ return listen(docL, {p: p, cb: cb, err: err}, fireDoc); },
      set: function(d){ return put(p, d); },
      delete: function(){ return del(p); }
    };
  }
  function collection(p){
    return {
      onSnapshot: function(cb, err){ return listen(colL, {p: p, cb: cb, err: err}, fireCol); },
      doc: function(i){ return doc(p + '/' + i); }
    };
  }
  return {doc: doc, collection: collection};
}

function sbUser(sb, uid){
  return {
    isOwner: async function(){ return CUENTA && CUENTA.rol === 'coord'; },
    id: async function(){ return uid; },
    can: async function(){ return true; },
    profiles: async function(ids){
      var r = await sb.from('miembros').select('user_id,nombre').in('user_id', ids);
      var o = {}; (r.data || []).forEach(function(x){ o[x.user_id] = {name: x.nombre}; });
      return o;
    }
  };
}

var sbDownloads = {
  save: async function(o){
    var blob = o.data instanceof Blob ? o.data : new Blob([o.data], {type: 'application/json'});
    var url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = o.filename; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function(){ URL.revokeObjectURL(url); }, 4000);
  }
};

