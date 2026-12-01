// Metodix · Correo al entrenador que coordinación ha dado de «baja con 30 días».
// Le explica que durante 30 días puede entrar solo para consultar y descargar en PDF
// sus fichas y sus apuntes privados, y la fecha en que se borrarán.
//
// Secretos (los mismos que comentar-ficha): BREVO_API_KEY y BREVO_REMITENTE.
import { createClient } from 'npm:@supabase/supabase-js@2';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const METODIX_URL = 'https://metodix-app.github.io/';
function respuesta(o: unknown, status = 200) {
  return new Response(JSON.stringify(o), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
}
function esc(s: unknown) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return respuesta({ error: 'Método no permitido' }, 405);
  try {
    const { club_id, user_id } = await req.json();
    if (!club_id || !user_id) return respuesta({ error: 'Faltan datos' }, 400);
    const url = Deno.env.get('SUPABASE_URL')!;
    const usuario = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, {
      global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } },
    });
    const { data: esCoord } = await usuario.rpc('soy_coord_en', { c: club_id });
    if (esCoord !== true) return respuesta({ error: 'Solo coordinación' }, 403);

    const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const { data: m } = await admin.from('miembros').select('nombre, baja_hasta')
      .eq('club_id', club_id).eq('user_id', user_id).maybeSingle();
    if (!m?.baja_hasta) return respuesta({ error: 'Ese entrenador no está de baja con 30 días' }, 404);
    const { data: u } = await admin.auth.admin.getUserById(user_id);
    const correo = u?.user?.email;
    if (!correo) return respuesta({ error: 'Sin correo' }, 404);
    const { data: club } = await admin.from('clubs').select('nombre').eq('id', club_id).maybeSingle();
    const hasta = new Date(m.baja_hasta).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Madrid' });
    const nombreClub = club?.nombre ?? 'el club';
    const html = `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.5;color:#1a1a1a">
<p>Hola, ${esc(m.nombre)}:</p>
<p>Coordinación de <b>${esc(nombreClub)}</b> te ha dado de baja en Metodix.</p>
<p>Hasta el <b>${esc(hasta)}</b> puedes entrar para <b>consultar y descargar en PDF</b> tus fichas de partido y tus apuntes privados. No se puede editar nada.</p>
<p>Ese día se borrarán tus apuntes privados y tu acceso a este club. Las fichas de partido se quedan en el club, sin tus apuntes.</p>
<p><a href="${METODIX_URL}">Entrar en Metodix</a></p></div>`;
    const r = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: { 'api-key': Deno.env.get('BREVO_API_KEY')!, 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({
        sender: { name: 'Metodix', email: Deno.env.get('BREVO_REMITENTE') },
        to: [{ email: correo, name: m.nombre || undefined }],
        subject: `Baja en Metodix (${nombreClub}): tienes hasta el ${hasta} para descargar tus fichas`,
        htmlContent: html,
        textContent: `Coordinación de ${nombreClub} te ha dado de baja en Metodix. Hasta el ${hasta} puedes entrar para consultar y descargar en PDF tus fichas y tus apuntes privados. Ese día se borrarán tus apuntes y tu acceso a este club. Las fichas se quedan en el club. ${METODIX_URL}`,
      }),
    });
    if (!r.ok) return respuesta({ error: 'Brevo no ha aceptado el correo (' + r.status + ')' }, 502);
    return respuesta({ ok: true });
  } catch (e) {
    return respuesta({ error: (e as Error).message || 'Error' }, 500);
  }
});
