// Metodix · «Comentar al entrenador (correo)»
// Coordinación escribe un comentario sobre una ficha de partido y le llega por correo
// (Brevo) al entrenador que la rellenó, con un enlace a la ficha. El comentario NO se guarda.
//
// Secretos que hay que poner en Supabase (Edge Functions → Secrets), los escribe Carlos:
//   BREVO_API_KEY    → clave de la API de Brevo (plan gratuito)
//   BREVO_REMITENTE  → correo remitente ya verificado en Brevo
// SUPABASE_URL, SUPABASE_ANON_KEY y SUPABASE_SERVICE_ROLE_KEY los pone Supabase solo.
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
    const { club_id, partido_id, texto } = await req.json();
    const comentario = String(texto ?? '').trim();
    if (!club_id || !partido_id || comentario.length < 2 || comentario.length > 3000) {
      return respuesta({ error: 'Faltan datos o el comentario es demasiado largo' }, 400);
    }
    const url = Deno.env.get('SUPABASE_URL')!;
    // 1) ¿Quién pide esto? Con su propia sesión: tiene que ser coordinación de ESE club.
    const usuario = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, {
      global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } },
    });
    const { data: yo } = await usuario.auth.getUser();
    if (!yo?.user) return respuesta({ error: 'Sin sesión' }, 401);
    const { data: esCoord } = await usuario.rpc('soy_coord_en', { c: club_id });
    if (esCoord !== true) return respuesta({ error: 'Solo coordinación puede comentar fichas' }, 403);

    // 2) Datos de la ficha y del entrenador (con permisos de servidor; nunca se leen los apuntes privados)
    const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const { data: ficha } = await admin.from('fichas_partido')
      .select('autor, autor_nombre, fecha').eq('club_id', club_id).eq('partido_id', partido_id).maybeSingle();
    if (!ficha?.autor) return respuesta({ error: 'La ficha no tiene entrenador' }, 404);
    const { data: entrenador } = await admin.auth.admin.getUserById(ficha.autor);
    const correo = entrenador?.user?.email;
    if (!correo) return respuesta({ error: 'El entrenador ya no tiene cuenta' }, 404);
    const [{ data: club }, { data: coord }, { data: partido }] = await Promise.all([
      admin.from('clubs').select('nombre').eq('id', club_id).maybeSingle(),
      admin.from('miembros').select('nombre').eq('user_id', yo.user.id).eq('club_id', club_id).maybeSingle(),
      admin.from('docs').select('data').eq('club_id', club_id).eq('path', 'partidos/' + partido_id).maybeSingle(),
    ]);
    const rival = partido?.data?.rival ?? 'el rival';
    const fecha = ficha.fecha ? new Date(ficha.fecha + 'T12:00:00').toLocaleDateString('es-ES') : '';
    const enlace = METODIX_URL + '#ficha=' + club_id + '/' + encodeURIComponent(partido_id);
    const quien = coord?.nombre || 'Coordinación';
    const asunto = `Comentario de coordinación · partido contra ${rival}${fecha ? ' (' + fecha + ')' : ''}`;
    const html = `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.5;color:#1a1a1a">
<p>Hola, ${esc(ficha.autor_nombre)}:</p>
<p>${esc(quien)} (${esc(club?.nombre ?? '')}) te ha dejado un comentario sobre tu ficha del partido contra <b>${esc(rival)}</b>${fecha ? ' del ' + esc(fecha) : ''}:</p>
<blockquote style="margin:12px 0;padding:10px 14px;border-left:4px solid #999;background:#f5f5f5;white-space:pre-wrap">${esc(comentario)}</blockquote>
<p><a href="${esc(enlace)}">Abrir la ficha en Metodix</a></p>
<p style="color:#666;font-size:13px">Este comentario no se guarda en Metodix. Puedes responder a este correo para contestar a coordinación.</p></div>`;

    // 3) Envío con Brevo
    const r = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: { 'api-key': Deno.env.get('BREVO_API_KEY')!, 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({
        sender: { name: 'Metodix', email: Deno.env.get('BREVO_REMITENTE') },
        to: [{ email: correo, name: ficha.autor_nombre || undefined }],
        replyTo: yo.user.email ? { email: yo.user.email, name: quien } : undefined,
        subject: asunto,
        htmlContent: html,
        textContent: `${quien} te ha dejado un comentario sobre tu ficha del partido contra ${rival}:\n\n${comentario}\n\nAbrir la ficha: ${enlace}`,
      }),
    });
    if (!r.ok) return respuesta({ error: 'Brevo no ha aceptado el correo (' + r.status + ')' }, 502);
    return respuesta({ ok: true });
  } catch (e) {
    return respuesta({ error: (e as Error).message || 'Error' }, 500);
  }
});
