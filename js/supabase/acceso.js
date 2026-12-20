'use strict';

/* ---------- Pantalla de acceso ---------- */

/* Colores: tema general de Metodix (azul Asturias, rojo Gijón y blanco) y tema de cada club */
function mezcla(hex, con, t){ var a = parseInt(hex.slice(1), 16), b = parseInt(con.slice(1), 16);
  var r = Math.round(((a>>16)&255)*(1-t) + ((b>>16)&255)*t), g = Math.round(((a>>8)&255)*(1-t) + ((b>>8)&255)*t), bl = Math.round((a&255)*(1-t) + (b&255)*t);
  return '#' + ((1<<24) + (r<<16) + (g<<8) + bl).toString(16).slice(1); }
function oscuro(hex){ var n = parseInt(hex.slice(1), 16); return (0.299*((n>>16)&255) + 0.587*((n>>8)&255) + 0.114*(n&255)) < 150; }
function aplicaTema(c1, c2, stripe){
  S.temaActual = [c1, c2, stripe];
  var r = document.documentElement.style, W = oscuroOn() ? '#0F1522' : '#ffffff';
  if(oscuroOn() && oscuro(c1)) c1 = mezcla(c1, '#ffffff', .42);
  r.setProperty('--green', c1); r.setProperty('--green-deep', mezcla(c1, '#000000', .2)); r.setProperty('--green-soft', mezcla(c1, W, .86));
  r.setProperty('--sky', c2); r.setProperty('--sky-deep', mezcla(c2, '#000000', .25)); r.setProperty('--sky-soft', mezcla(c2, W, .84));
  var c0 = S.temaActual[0], c02 = S.temaActual[1]; r.setProperty('--lg-1', oscuro(c0) ? c0 : (oscuro(c02 || c0) ? c02 : mezcla(c0, '#000000', .55))); r.setProperty('--lg-2', c02 || '#C9A227');
  r.setProperty('--ok', c1); r.setProperty('--ok-soft', mezcla(c1, W, .86));
  r.setProperty('--on-green', oscuro(c1) ? '#fff' : '#0E1B3D');
  r.setProperty('--stripe', stripe || ('linear-gradient(90deg,' + c1 + ' 0%,' + c1 + ' 55%,' + c2 + ' 55%,' + c2 + ' 100%)'));
  r.setProperty('--metal', 'linear-gradient(115deg,' + mezcla(c1, W, .88) + ' 0%,' + mezcla(c2, W, .88) + ' 60%,' + (oscuroOn() ? '#141C2B' : '#F7F9F8') + ' 100%)');
  coloresBase(S.temaActual[0], S.temaActual[1], !!stripe);
}
/* Azul (color oscuro) y dorado (color de acento) de la interfaz: salen de los dos colores del club.
   Con el tema general de Metodix (pantalla de acceso) se quedan los de la hoja de estilos. */
var BASE_VARS = ['--navy', '--gold', '--gold-deep', '--gold-soft', '--on-gold', '--date-dk-1', '--date-dk-2', '--date-dk-sm'];
/* Aclara un color manteniendo su tono (para las fechas en modo oscuro): el canal más alto llega a «tope». */
function aviva(hex, tope){ var n = parseInt(hex.slice(1), 16), c = [(n>>16)&255, (n>>8)&255, n&255], m = Math.max(c[0], c[1], c[2], 1);
  if(m >= tope) return hex; return '#' + c.map(function(v){ return ('0' + Math.round(v * tope / m).toString(16)).slice(-2); }).join(''); }
function coloresBase(c1, c2, general){
  var r = document.documentElement.style;
  if(general || !c1){ BASE_VARS.forEach(function(v){ r.removeProperty(v); }); return; }
  c2 = c2 || c1;
  var nav = oscuro(c1) ? c1 : (oscuro(c2) ? c2 : mezcla(c1, '#000000', .55)), acento = nav === c2 ? c1 : c2;
  r.setProperty('--navy', nav); r.setProperty('--gold', acento);
  r.setProperty('--gold-deep', oscuro(acento) ? acento : mezcla(acento, '#000000', .3));
  r.setProperty('--gold-soft', mezcla(acento, '#ffffff', .75));
  r.setProperty('--on-gold', oscuro(acento) ? '#ffffff' : nav);
  r.setProperty('--date-dk-1', aviva(nav, 154)); r.setProperty('--date-dk-2', aviva(nav, 190));
  r.setProperty('--date-dk-sm', mezcla(acento, '#ffffff', .45));
}
var CELESTE = '#3E9FD8', GRANATE = '#7B1E30', AMARILLO = '#F2C230';
function temaMetodix(){ document.body.classList.add('brand');
  aplicaTema(GRANATE, CELESTE, 'linear-gradient(90deg,' + CELESTE + ' 0 33.3%,' + AMARILLO + ' 33.3% 66.6%,' + GRANATE + ' 66.6% 100%)'); }
function temaClub(c1, c2){ document.body.classList.remove('brand'); aplicaTema(c1 || '#0E1B3D', c2 || '#C9A227'); }

function vLogin(modo, msg){
  var h = '<header class="band"><div class="inner"><img src="favicon.svg" alt="" width="54" height="54" style="border-radius:13px;flex:none"><h1 style="margin-right:auto"><span class="mx-a">Meto</span><span class="mx-b">dix</span><small>Metodología y sesiones de fútbol formativo</small></h1></div></header>' +
    '<main class="inner" style="max-width:460px"><div class="card" style="margin-top:28px"><div class="brand-flag" aria-hidden="true"><i style="background:'+CELESTE+'"></i><i style="background:'+AMARILLO+'"></i><i style="background:'+GRANATE+'"></i></div><form id="acceso" class="edit" data-modo="'+modo+'">';
  if(modo === 'entrar'){
    h += '<h2 style="font:700 26px/1.1 var(--display)">Entrar</h2>' +
      '<div class="field"><label for="ac-email">Correo electrónico</label><input id="ac-email" type="email" autocomplete="email" required></div>' +
      '<div class="field"><label for="ac-pass">Contraseña</label><input id="ac-pass" type="password" autocomplete="current-password" required minlength="6"></div>' +
      '<button class="btn" type="submit">Entrar</button>' +
      '<div class="row" style="justify-content:space-between"><button type="button" class="btn ghost small" data-acc="registro">Crear cuenta</button><button type="button" class="btn ghost small" data-acc="olvido">He olvidado la contraseña</button></div>';
  } else if(modo === 'registro'){
    h += '<h2 style="font:700 26px/1.1 var(--display)">Crear cuenta</h2>' +
      '<p class="note">Necesitas el código de tu club. Te lo da la coordinación.</p>' +
      '<div class="field"><label for="ac-nombre">Nombre y apellidos</label><input id="ac-nombre" autocomplete="name" required></div>' +
      '<div class="field"><label for="ac-codigo">Código del club</label><input id="ac-codigo" autocapitalize="characters" required></div>' +
      '<div class="field"><label for="ac-email">Correo electrónico</label><input id="ac-email" type="email" autocomplete="email" required></div>' +
      '<div class="field"><label for="ac-pass">Contraseña (mínimo 6 caracteres)</label><input id="ac-pass" type="password" autocomplete="new-password" required minlength="6"></div>' +
      '<button class="btn" type="submit">Crear cuenta</button>' +
      '<button type="button" class="btn ghost small" data-acc="entrar">Ya tengo cuenta</button>';
  } else if(modo === 'club'){
    h += '<h2 style="font:700 26px/1.1 var(--display)">Únete a tu club</h2>' +
      '<p class="note">Tu cuenta todavía no está en ningún club. Escribe el código que te ha dado la coordinación.</p>' +
      '<div class="field"><label for="ac-nombre">Nombre y apellidos</label><input id="ac-nombre" autocomplete="name"></div>' +
      '<div class="field"><label for="ac-codigo">Código del club</label><input id="ac-codigo" autocapitalize="characters" required></div>' +
      '<button class="btn" type="submit">Unirme</button>' +
      '<button type="button" class="btn ghost small" data-acc="salir">Salir</button>';
  } else if(modo === 'olvido'){
    h += '<h2 style="font:700 26px/1.1 var(--display)">Recuperar contraseña</h2>' +
      '<p class="note">Te enviaremos un correo con un enlace para poner una contraseña nueva.</p>' +
      '<div class="field"><label for="ac-email">Correo electrónico</label><input id="ac-email" type="email" autocomplete="email" required></div>' +
      '<button class="btn" type="submit">Enviar enlace</button>' +
      '<button type="button" class="btn ghost small" data-acc="entrar">Volver</button>';
  } else if(modo === 'bienvenida'){
    h += '<h2 style="font:700 26px/1.1 var(--display)">Bienvenido a ' + esc((CUENTA && CUENTA.club) || 'tu club') + '</h2>' +
      '<p class="note">La coordinación te ha dado de alta. Para terminar, escribe tu nombre y elige una contraseña: con ella entrarás las próximas veces.</p>' +
      '<div class="field"><label for="ac-nombre">Nombre y apellidos</label><input id="ac-nombre" autocomplete="name" value="' + esc((CUENTA && CUENTA.nombre) || '') + '" required></div>' +
      '<div class="field"><label for="ac-pass">Contraseña (mínimo 6 caracteres)</label><input id="ac-pass" type="password" autocomplete="new-password" required minlength="6"></div>' +
      '<button class="btn" type="submit">Entrar en la plataforma</button>';
  } else if(modo === 'nueva'){
    h += '<h2 style="font:700 26px/1.1 var(--display)">Nueva contraseña</h2>' +
      '<div class="field"><label for="ac-pass">Contraseña nueva (mínimo 6 caracteres)</label><input id="ac-pass" type="password" autocomplete="new-password" required minlength="6"></div>' +
      '<button class="btn" type="submit">Guardar</button>';
  }
  if(msg) h += '<p class="banner" role="status">' + esc(msg) + '</p>';
  return h + '</form></div><p class="brand-foot">Hecho en Asturias</p></main>';
}
function acceso(modo, msg){ if(modo !== 'bienvenida') temaMetodix(); S.ready = true; S.acceso = modo; S.accesoMsg = msg || ''; app.innerHTML = vLogin(modo, msg); }

document.addEventListener('click', function(e){
  var b = e.target.closest('[data-acc]'); if(!b || !SB) return;
  var m = b.dataset.acc;
  if(m === 'salir'){ SB.auth.signOut().then(function(){ location.reload(); }); return; }
  acceso(m);
});
document.addEventListener('submit', async function(e){
  if(e.target.id !== 'acceso' || !SB) return;
  e.preventDefault();
  var f = e.target, modo = f.dataset.modo, btn = f.querySelector('button[type=submit]');
  function v(id){ var el = document.getElementById(id); return el ? el.value.trim() : ''; }
  btn.disabled = true;
  try{
    if(modo === 'entrar'){
      var r = await SB.auth.signInWithPassword({email: v('ac-email'), password: document.getElementById('ac-pass').value});
      if(r.error) throw r.error;
      location.reload();
    } else if(modo === 'registro'){
      var r2 = await SB.auth.signUp({email: v('ac-email'), password: document.getElementById('ac-pass').value,
        options: {data: {nombre: v('ac-nombre'), codigo: v('ac-codigo').toUpperCase()}, emailRedirectTo: location.origin + location.pathname}});
      if(r2.error) throw r2.error;
      if(r2.data.session){ location.reload(); }
      else acceso('entrar', 'Te hemos enviado un correo para confirmar tu cuenta. Ábrelo, pulsa el enlace y después entra aquí con tu correo y contraseña.');
    } else if(modo === 'club'){
      var r3 = await SB.rpc('unirse_club', {codigo: v('ac-codigo'), nombre: v('ac-nombre')});
      if(r3.error) throw r3.error;
      location.reload();
    } else if(modo === 'olvido'){
      var r4 = await SB.auth.resetPasswordForEmail(v('ac-email'), {redirectTo: location.origin + location.pathname});
      if(r4.error) throw r4.error;
      acceso('entrar', 'Si ese correo tiene cuenta, te llegará un enlace en unos minutos.');
    } else if(modo === 'bienvenida'){
      var r6 = await SB.auth.updateUser({password: document.getElementById('ac-pass').value, data: {sinClave: false}});
      if(r6.error) throw r6.error;
      await SB.rpc('cambiar_nombre', {n: v('ac-nombre')});
      location.hash = ''; location.reload();
    } else if(modo === 'nueva'){
      var r5 = await SB.auth.updateUser({password: document.getElementById('ac-pass').value});
      if(r5.error) throw r5.error;
      location.hash = ''; location.reload();
    }
  }catch(err){
    var m = (err && err.message) || 'Algo ha fallado.';
    if(/Invalid login/i.test(m)) m = 'Correo o contraseña incorrectos.';
    else if(/Email not confirmed/i.test(m)) m = 'Todavía no has confirmado tu correo. Revisa tu bandeja de entrada (y la de spam).';
    else if(/already registered/i.test(m)) m = 'Ya hay una cuenta con ese correo. Entra con ella.';
    else if(/rate limit/i.test(m)) m = 'Se han enviado demasiados correos en poco tiempo. Prueba de nuevo dentro de un rato.';
    var p = f.querySelector('.banner'); if(!p){ p = document.createElement('p'); p.className = 'banner'; f.appendChild(p); }
    p.textContent = m; btn.disabled = false;
  }
});

/* Devuelve {db, dl, u} si hay sesión y club; si no, muestra la pantalla de acceso y devuelve null */
async function sbInit(){
  aplicaApariencia();
  if(!window.supabase){ acceso('entrar', 'No se ha podido cargar la conexión. Comprueba tu internet y recarga la página.'); return null; }
  SB = window.supabase.createClient(SB_URL, SB_KEY, {auth: {flowType: 'implicit', detectSessionInUrl: true, persistSession: true}});
  if(/type=recovery/.test(location.hash)){
    await new Promise(function(r){ setTimeout(r, 400); });
    acceso('nueva'); return null;
  }
  var ses = (await SB.auth.getSession()).data.session;
  if(!ses){ acceso('entrar'); return null; }
  var uid = ses.user.id, md = ses.user.user_metadata || {};
  S.email = ses.user.email || '';
  var inv = await SB.rpc('aceptar_invitacion');
  var invClub = (!inv.error && inv.data && inv.data.club_id) ? inv.data.club_id : null;
  var lista = (await SB.rpc('mis_clubes')).data || [];
  if(!lista.length && md.codigo){
    var j = await SB.rpc('unirse_club', {codigo: md.codigo, nombre: md.nombre || ''});
    if(!j.error) lista = (await SB.rpc('mis_clubes')).data || [];
  }
  if(!lista.length){ acceso('club'); return null; }
  S.misClubes = lista;
  var pref = invClub; try{ pref = pref || localStorage.getItem('metodix-club'); }catch(e){}
  var enl = fichaDelEnlace(); if(enl && lista.some(function(x){ return x.club_id === enl.club; })) pref = enl.club;
  CUENTA = lista.find(function(x){ return x.club_id === pref; }) || lista[0];
  try{ localStorage.setItem('metodix-club', CUENTA.club_id); }catch(e){}
  if(invClub && md.sinClave) S.bienvenida = true;
  if(S.bienvenida || (ses.user.user_metadata || {}).sinClave){ S.clubName = CUENTA.club; acceso('bienvenida'); temaClub(CUENTA.color1, CUENTA.color2); return null; }
  S.clubName = CUENTA.club;
  temaClub(CUENTA.color1, CUENTA.color2);
  return {db: sbDb(SB, CUENTA.club_id), dl: sbDownloads, u: sbUser(SB, uid)};
}


