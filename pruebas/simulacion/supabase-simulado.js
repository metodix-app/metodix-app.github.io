/* Supabase simulado para las pruebas. SOLO datos inventados: nunca nombres, correos ni datos reales.

   Escenario según la dirección de la página:
     /                      coordinador (Ana Prueba) con sesión iniciada
     /?como=entrenador      entrenador del Alevín (Luis Ejemplo)
     /?como=admin           coordinador que además es administrador de Metodix
     /?como=baja            entrenador dado de baja
     /?como=sinplan         coordinador de un club sin planificación (sin mesociclos)
     /?sinsesion            sin sesión iniciada (pantalla de entrada)

   Todo lo que la app guarda queda en memoria (se ve al instante) y se apunta en
   window.__registro para que las pruebas puedan comprobar qué se ha guardado. */
(function () {
  var parametros = new URLSearchParams(location.search);
  var COMO = parametros.get('como') || 'coord';
  var CON_SESION = !parametros.has('sinsesion');

  var MESOS = [
    { id: '1', p: 'pm', sp: null, s: 'Ofrecer línea de pase', ini: '2026-09-07', fin: '2026-10-11' },
    { id: '2', p: 'pf', sp: 'pm', s: 'Pase y movimiento', ini: '2026-10-12', fin: '2026-11-15' },
    { id: '3', p: 'pa', sp: 'pf', s: 'Perfil y orientación', ini: '2026-11-16', fin: '2026-12-20' },
    { id: '4', p: 'sb', sp: 'pa', s: 'Superioridades', ini: '2027-01-07', fin: '2027-02-07' },
    { id: '5', p: 'ap', sp: 'sb', s: 'Salida de balón y progresión', ini: '2027-02-08', fin: '2027-03-14' },
    { id: '6', p: 'rp', sp: 'ap', s: 'Amplitud y profundidad', ini: '2027-03-15', fin: '2027-04-18' },
    { id: '7', p: 'jc', sp: 'rp', s: 'Reacción tras pérdida', ini: '2027-04-19', fin: '2027-05-23' },
    { id: '8', p: 'co', sp: null, s: 'Según lo que haya fallado', ini: '2027-05-24', fin: '2027-06-20' }
  ];
  var EQUIPOS = [
    { id: 'pbj', n: 'Prebenjamín', e: 'ini', mod: 'sala', dias: [1, 3], dur: 60 },
    { id: 'bjm', n: 'Benjamín', e: 'ini', mod: 'sala', dias: [1, 3], dur: 75 },
    { id: 'ale', n: 'Alevín', e: 'des', mod: 'campo', dias: [1, 3], dur: 90 },
    { id: 'inf', n: 'Infantil', e: 'per', mod: 'campo', dias: [1, 3, 5], dur: 90 },
    { id: 'cad', n: 'Cadete', e: 'per', mod: 'campo', dias: [1, 3, 5], dur: 90 },
    { id: 'juv', n: 'Juvenil', e: 'ren', mod: 'campo', dias: [1, 3, 5], dur: 90 }
  ];
  var CFG = { teams: EQUIPOS, mesos: MESOS };
  var CFG_CLUB = COMO === 'sinplan' ? { teams: EQUIPOS, mesos: [] } : CFG;

  var ANA = { id: 'u1', email: 'ana@ejemplo.com', nombre: 'Ana Prueba' };
  var LUIS = { id: 'u2', email: 'luis@ejemplo.com', nombre: 'Luis Ejemplo' };
  var YO = COMO === 'entrenador' || COMO === 'baja' ? LUIS : ANA;
  var ROL = YO === LUIS ? 'entrenador' : 'coord';

  // Banco de ejercicios inventado: 3 por cada parte de la sesión, válidos para todas las etapas y principios.
  var ETAPAS = ['ini', 'des', 'per', 'ren'];
  var PRINCIPIOS = ['pm', 'pf', 'pa', 'sb', 'ap', 'rp', 'jc', 'co'];
  var TIPOS = [
    ['act', 'Activación inventada', false],
    ['pri', 'Rondo inventado', false, 'a'],
    ['pri', 'Juego de finalización inventado', true],
    ['par', 'Partido inventado', true],
    ['cal', 'Vuelta a la calma inventada', false],
    ['rue', 'Rueda de pases inventada', false]
  ];
  var ejercicios = [];
  TIPOS.forEach(function (tipo, t) {
    for (var n = 1; n <= 3; n++) {
      var id = 'ej' + t + n;
      var datos = {
        id: id, n: tipo[1] + ' ' + n, s: tipo[0], e: ETAPAS, pr: 'pa', prs: PRINCIPIOS,
        o: 'Objetivo inventado ' + n, g: 'Organización inventada {regla}', c: 'Consigna inventada', mod: 'ambos',
        d: { w: 30, h: 20, p: [['a', 5, 5, '1'], ['a', 12, 9, '2'], ['b', 18, 12, '']], f: [['p', 5, 5, 12, 9]] }
      };
      if (tipo[2]) { datos.d.g = [[30, 10, 3, 'v']]; datos.fin = 1; }
      if (tipo[3]) datos.sv = tipo[3];
      if (tipo[0] === 'cal') { datos.pre = 1; datos.post = 1; }
      ejercicios.push({ id: id, club_id: null, grupo: 'drive', orden: ejercicios.length, estado: 'publicado', propuesta: null, data: datos });
    }
  });

  // Un ejercicio preparado esperando a que el administrador lo publique
  ejercicios.push({ id: 'rev1', club_id: null, grupo: 'drive', orden: 99, estado: 'revision', propuesta: 'pr2', data: { id: 'rev1', n: 'Ejercicio en revisión inventado', s: 'pri', e: ETAPAS, pr: 'pa', o: 'Objetivo inventado', g: 'Organización inventada', c: 'Consigna inventada', d: { w: 20, h: 15, p: [['a', 5, 5, '1']] } } });

  var T = {
    config_general: [{ id: 'general', data: CFG }],
    docs: [
      { club_id: 'c1', path: 'config/club', data: CFG_CLUB },
      { club_id: 'c1', path: 'config/asignaciones', data: { entrenadores: { u2: ['ale'] } } },
      { club_id: 'c1', path: 'solicitudes/u3', data: { equipo: 'cad', t: 1765800000000 } },
      { club_id: 'c1', path: 'partidos/p1', data: { equipo: 'ale', rival: 'CD Inventado', fecha: '2026-12-12', hora: '11:00', local: true } },
      { club_id: 'c1', path: 'partidos/p2', data: { equipo: 'ale', rival: 'CF Ficticio', fecha: '2026-11-28', hora: '12:00', local: false } },
      { club_id: 'c1', path: 'cuentas/u2/propuestas/pr1', data: { id: 'pr1', equipo: 'ale', nombre: 'Rondo propuesto inventado', estado: 'pendiente', etapas: ['des'], t: 1765000000000 } }
    ],
    miembros: [
      { user_id: 'u1', nombre: 'Ana Prueba', club_id: 'c1', rol: 'coord', equipos: ['ale', 'inf'] },
      { user_id: 'u2', nombre: 'Luis Ejemplo', club_id: 'c1', rol: 'entrenador', equipos: ['ale'] },
      { user_id: 'u3', nombre: 'Marta Ficticia', club_id: 'c1', rol: 'entrenador', equipos: [] }
    ],
    ejercicios: ejercicios,
    invitaciones: [{ id: 'i1', club_id: 'c1', email: 'pendiente@ejemplo.com', nombre: 'Entrenador Pendiente', equipo: 'inf', created_at: '2026-12-10T10:00:00Z' }],
    // Ficha cerrada por el entrenador (Luis) del partido p2
    fichas_partido: [{
      club_id: 'c1', partido_id: 'p2', equipo: 'ale', rival: 'cf ficticio', temporada: '2026-27', fecha: '2026-11-28',
      estado: 'cerrada', autor: 'u2', autor_nombre: 'Luis Ejemplo', cerrada_en: '2026-11-29T10:00:00Z', actualizado: '2026-11-29T10:00:00Z',
      data: { sisPropio: '1-4-3-3', sisRival: '1-4-4-2', cambios: [], goles: [], fases: { ao: { n: 3, t: 'Texto inventado' } }, rivalTxt: 'Rival inventado', mas: [], menos: [], idaVuelta: '',
        partido: { equipo: 'ale', rival: 'CF Ficticio', fecha: '2026-11-28', gf: 1, gc: 0 } }
    }],
    apuntes_privados: []
  };
  var RPC = {
    mi_cuenta: { club_id: 'c1', club: 'Club Prueba', rol: ROL, nombre: YO.nombre, admin: COMO === 'admin', equipos: ROL === 'coord' ? ['ale', 'inf'] : ['ale'] },
    mis_clubes: [
      { club_id: 'c1', club: 'Club Prueba', rol: ROL, nombre: YO.nombre, admin: COMO === 'admin', color1: '#0E1B3D', color2: '#C9A227', equipos: ROL === 'coord' ? [] : ['ale'] },
      { club_id: 'c2', club: 'Club Segundo Inventado', rol: 'entrenador', nombre: YO.nombre, admin: COMO === 'admin', color1: '#7A1F2B', color2: '#F2F2F2', equipos: [] }
    ],
    admin_clubes: [{ id: 'c1', nombre: 'Club Prueba', codigo_coordinacion: 'COORD-PRUEBA', codigo_entrenador: 'ENTR-PRUEBA', color1: '#0E1B3D', color2: '#C9A227', miembros: 2, coordinadores: 1, config: CFG }],
    admin_propuestas: [
      { path: 'cuentas/u2/propuestas/pr1', club_id: 'c1', club: 'Club Prueba', data: { id: 'pr1', equipo: 'ale', nombre: 'Rondo propuesto inventado', objetivo: 'Objetivo inventado', estado: 'pendiente', etapas: ['des'], t: 1765000000000 } },
      { path: 'cuentas/u2/propuestas/pr2', club_id: 'c1', club: 'Club Prueba', data: { id: 'pr2', equipo: 'ale', nombre: 'Juego propuesto inventado', estado: 'aprobada', etapas: ['des'], t: 1764000000000 } }
    ],
    bajas_club: [],
    mi_baja: COMO === 'baja' ? '2026-12-31T10:00:00Z' : null, // fecha hasta la que puede descargar sus fichas
    aceptar_invitacion: null,
    unirse_club: { club_id: 'c1' },
    cambiar_nombre: null,
    salir_club: null,
    dar_baja_entrenador: null,
    admin_guardar_club: { id: 'c1' },
    admin_guardar_propuesta: null
  };

  // El registro se guarda también en sessionStorage para que sobreviva a las recargas de la página
  var registro = (window.__registro = JSON.parse(sessionStorage.getItem('__registro') || '[]'));
  var apuntar = registro.push.bind(registro);
  registro.push = function (x) { var n = apuntar(x); try { sessionStorage.setItem('__registro', JSON.stringify(registro)); } catch (e) {} return n; };
  var copia = function (x) { return x == null ? x : JSON.parse(JSON.stringify(x)); };
  var CLAVES = ['path', 'partido_id', 'email', 'id', 'user_id'];
  var mismaFila = function (a, b) {
    for (var i = 0; i < CLAVES.length; i++) {
      var k = CLAVES[i];
      if (a[k] !== undefined && b[k] !== undefined) return a[k] === b[k] && (a.club_id === undefined || b.club_id === undefined || a.club_id === b.club_id);
    }
    return false;
  };

  function Consulta(tabla) { this.tabla = tabla; this.filtros = []; this.una = false; this.op = 'select'; this.valor = null; }
  ['select', 'order', 'range', 'limit', 'is', 'filter', 'match', 'gte', 'lte', 'gt', 'lt', 'not', 'or', 'contains', 'overlaps', 'textSearch', 'csv', 'returns', 'abortSignal'].forEach(function (m) {
    Consulta.prototype[m] = function () { return this; };
  });
  Consulta.prototype.eq = function (k, v) { this.filtros.push(function (f) { return f[k] === undefined || f[k] === v; }); return this; };
  Consulta.prototype.neq = function (k, v) { this.filtros.push(function (f) { return f[k] !== v; }); return this; };
  Consulta.prototype.like = Consulta.prototype.ilike = function (k, patron) {
    var re = new RegExp('^' + patron.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/%/g, '.*').replace(/_/g, '.') + '$', 'i');
    this.filtros.push(function (f) { return re.test(String(f[k])); }); return this;
  };
  Consulta.prototype.in = function (k, v) { this.filtros.push(function (f) { return v.indexOf(f[k]) >= 0; }); return this; };
  ['insert', 'upsert', 'update', 'delete'].forEach(function (m) {
    Consulta.prototype[m] = function (valor) { this.op = m; this.valor = valor; return this; };
  });
  Consulta.prototype.single = Consulta.prototype.maybeSingle = function () { this.una = true; return this; };
  Consulta.prototype.then = function (bien, mal) {
    var tabla = (T[this.tabla] = T[this.tabla] || []);
    var filtros = this.filtros;
    var pasa = function (f) { return filtros.every(function (fn) { return fn(f); }); };
    var salida = { data: null, error: null };
    if (this.op === 'select') {
      var filas = tabla.filter(pasa);
      salida.data = this.una ? copia(filas[0] || null) : copia(filas);
    } else {
      registro.push({ tabla: this.tabla, op: this.op, valor: copia(this.valor) });
      if (this.op === 'insert' || this.op === 'upsert') {
        [].concat(this.valor).forEach(function (nueva) {
          var i = tabla.findIndex(function (f) { return mismaFila(f, nueva); });
          if (i >= 0) tabla[i] = Object.assign({}, tabla[i], copia(nueva)); else tabla.push(copia(nueva));
        });
        salida.data = copia(this.valor);
      } else if (this.op === 'update') {
        var valor = this.valor;
        tabla.forEach(function (f, i) { if (pasa(f)) tabla[i] = Object.assign({}, f, copia(valor)); });
      } else if (this.op === 'delete') {
        T[this.tabla] = tabla.filter(function (f) { return !pasa(f); });
      }
    }
    return Promise.resolve(salida).then(bien, mal);
  };

  var sesion = { user: { id: YO.id, email: YO.email, user_metadata: {} } };
  var autenticado = CON_SESION;
  var auth = {
    getSession: async function () { return { data: { session: autenticado ? sesion : null } }; },
    signOut: async function () { registro.push({ auth: 'signOut' }); autenticado = false; return {}; },
    onAuthStateChange: function () { return { data: { subscription: { unsubscribe: function () {} } } }; }
  };
  ['signInWithPassword', 'signUp', 'resetPasswordForEmail', 'updateUser', 'signInWithOtp'].forEach(function (m) {
    auth[m] = async function (datos) {
      registro.push({ auth: m, valor: copia(datos) });
      if (m === 'signInWithPassword') autenticado = true;
      return { data: { user: sesion.user, session: sesion }, error: null };
    };
  });

  window.supabase = {
    createClient: function () {
      return {
        auth: auth,
        from: function (tabla) { return new Consulta(tabla); },
        rpc: async function (nombre, args) {
          registro.push({ rpc: nombre, valor: copia(args) });
          return { data: nombre in RPC ? copia(RPC[nombre]) : [], error: null };
        },
        channel: function () { var c = { on: function () { return c; }, subscribe: function () { return c; } }; return c; },
        removeChannel: function () {},
        storage: { from: function () { return {
          createSignedUrls: async function (rutas) { return { data: rutas.map(function (p) { return { path: p, signedUrl: '' }; }), error: null }; },
          upload: async function (ruta) { registro.push({ storage: 'upload', valor: ruta }); return { data: {}, error: null }; }
        }; } },
        functions: { invoke: async function (nombre, op) { registro.push({ funcion: nombre, valor: copia(op && op.body) }); return { data: {}, error: null }; } }
      };
    }
  };
})();
