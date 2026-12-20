/* Supabase simulado para las pruebas. SOLO datos inventados: nunca nombres, correos ni datos reales. */

(function(){
var CFG = {"teams": [{"id": "pbj", "n": "Prebenjamín", "e": "ini", "mod": "sala", "dias": [1, 3], "dur": 60}, {"id": "bjm", "n": "Benjamín", "e": "ini", "mod": "sala", "dias": [1, 3], "dur": 75}, {"id": "ale", "n": "Alevín", "e": "des", "mod": "campo", "dias": [1, 3], "dur": 90}, {"id": "inf", "n": "Infantil", "e": "per", "mod": "campo", "dias": [1, 3, 5], "dur": 90}, {"id": "cad", "n": "Cadete", "e": "per", "mod": "campo", "dias": [1, 3, 5], "dur": 90}, {"id": "juv", "n": "Juvenil", "e": "ren", "mod": "campo", "dias": [1, 3, 5], "dur": 90}], "mesos": [{"id": "1", "p": "pm", "sp": null, "s": "Ofrecer línea de pase", "ini": "2026-09-07", "fin": "2026-10-11"}, {"id": "2", "p": "pf", "sp": "pm", "s": "Pase y movimiento", "ini": "2026-10-12", "fin": "2026-11-15"}, {"id": "3", "p": "pa", "sp": "pf", "s": "Perfil y orientación", "ini": "2026-11-16", "fin": "2026-12-20"}, {"id": "4", "p": "sb", "sp": "pa", "s": "Superioridades", "ini": "2027-01-07", "fin": "2027-02-07"}, {"id": "5", "p": "ap", "sp": "sb", "s": "Salida de balón y progresión", "ini": "2027-02-08", "fin": "2027-03-14"}, {"id": "6", "p": "rp", "sp": "ap", "s": "Amplitud y profundidad", "ini": "2027-03-15", "fin": "2027-04-18"}, {"id": "7", "p": "jc", "sp": "rp", "s": "Reacción tras pérdida", "ini": "2027-04-19", "fin": "2027-05-23"}, {"id": "8", "p": "co", "sp": null, "s": "Según lo que haya fallado", "ini": "2027-05-24", "fin": "2027-06-20"}]};
var T = {
  config_general: [{id:'general', data: CFG}],
  docs: [{club_id:'c1', path:'config/club', data: CFG},
         {club_id:'c1', path:'partidos/p1', data:{equipo:'ale', rival:'CD Inventado', fecha:'2026-12-12', hora:'11:00', local:true}}],
  miembros: [{user_id:'u1', nombre:'Ana Prueba', club_id:'c1', rol:'coord', equipos:['ale','inf']},{user_id:'u2', nombre:'Luis Ejemplo', club_id:'c1', rol:'entrenador', equipos:['ale']}],
  ejercicios: [], invitaciones: [], fichas_partido: [], apuntes_privados: []
};
var RPC = {
  mi_cuenta: {club_id:'c1', club:'Club Prueba', rol:'coord', nombre:'Ana Prueba', admin:true, equipos:['ale','inf']},
  mis_clubes: [{club_id:'c1', club:'Club Prueba', rol:'coord'}],
  admin_clubes: [{id:'c1', nombre:'Club Prueba', codigo:'PRUEBA'}],
  admin_propuestas: [], bajas_club: [], mi_baja: null
};
function Q(table){ this.t = table; this.f = []; this.one = false; this.w = false; }
['select','order','range','limit','neq','is','filter','match','gte','lte','gt','lt','not','or','contains','like','ilike','overlaps','textSearch','csv','returns','abortSignal'].forEach(function(m){ Q.prototype[m] = function(){ return this; }; });
Q.prototype.eq = function(k, v){ this.f.push([k, v]); return this; };
Q.prototype.in = function(k, v){ this.f.push([k, v, 'in']); return this; };
['insert','upsert','update','delete'].forEach(function(m){ Q.prototype[m] = function(){ this.w = true; return this; }; });
Q.prototype.single = Q.prototype.maybeSingle = function(){ this.one = true; return this; };
Q.prototype.then = function(res, rej){
  var rows = (T[this.t] || []).filter(function(r){ return this.f.every(function(x){ return x[2] === 'in' ? x[1].indexOf(r[x[0]]) >= 0 : r[x[0]] === undefined || r[x[0]] === x[1]; }); }, this);
  var out = this.w ? {data: null, error: null} : {data: this.one ? (rows[0] || null) : JSON.parse(JSON.stringify(rows)), error: null};
  return Promise.resolve(out).then(res, rej);
};
var session = {user: {id: 'u1', email: 'ana@ejemplo.com', user_metadata: {}}};
var LOGGED = !/sinsesion/.test(location.search);
window.supabase = { createClient: function(){ return {
  auth: { getSession: async function(){ return {data: {session: LOGGED ? session : null}}; }, signOut: async function(){ return {}; },
          onAuthStateChange: function(){ return {data: {subscription: {unsubscribe: function(){}}}}; } },
  from: function(t){ return new Q(t); },
  rpc: async function(n){ return {data: n in RPC ? JSON.parse(JSON.stringify(RPC[n])) : [], error: null}; },
  channel: function(){ var c = {on: function(){ return c; }, subscribe: function(){ return c; }}; return c; },
  removeChannel: function(){},
  storage: { from: function(){ return { createSignedUrls: async function(k){ return {data: k.map(function(p){ return {path: p, signedUrl: ''}; }), error: null}; }, upload: async function(){ return {data: {}, error: null}; } }; } },
  functions: { invoke: async function(){ return {data: {}, error: null}; } }
}; } };
})();
