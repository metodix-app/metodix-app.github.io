// Plantilla del equipo y asistencia a la sesión (solo nombres inventados).
import { test, expect, abrir, app, abrirEquipo, pulsarDato, esperaGuardado } from './ayuda.js';

// Nombres inventados (ojo: la app ignora líneas que empiezan por «Jugador», «Nombre» o «Dorsal»: son cabeceras).
const LISTA = ['1 Alba Inventada portero', '2 Bruno Inventado', '3 Carla Inventada', '4 Dario Inventado', '5 Elena Inventada', '6 Fabio Inventado', '7 Gala Inventada', '8 Hugo Inventado'].join('\n');
const plantillaGuardada = (r) => r.tabla === 'docs' && r.op === 'upsert' && /plantillas/.test(r.valor.path);

async function abrirPlantilla(page) {
  await abrir(page);
  await abrirEquipo(page);
  await app(page).locator('summary', { hasText: 'Plantilla' }).click();
}

async function pegarLista(page) {
  await abrirPlantilla(page);
  await app(page).locator('summary', { hasText: 'Pegar la lista completa' }).click();
  await page.locator('#pl-ale').fill(LISTA);
  await pulsarDato(page, '[data-ev="pegar"]');
  await expect(app(page).locator('summary', { hasText: 'Plantilla' })).toContainText('8 jugadores');
}

test('pegar la lista completa crea la plantilla con su portero', async ({ page }) => {
  await pegarLista(page);
  await expect(app(page).locator('summary', { hasText: 'Plantilla' })).toContainText('1 portero');
  await expect(app(page)).toContainText('Hugo Inventado');
  await esperaGuardado(page, plantillaGuardada, 'guardar la plantilla');
});

test('añadir un jugador a mano', async ({ page }) => {
  await abrirPlantilla(page);
  await page.locator('#rd').fill('9');
  await page.locator('#rn').fill('Iker Inventado');
  await pulsarDato(page, '[data-act="rAdd"]');
  await expect(app(page).locator('summary', { hasText: 'Plantilla' })).toContainText('1 jugador');
  await expect(app(page)).toContainText('Iker Inventado');
  await esperaGuardado(page, plantillaGuardada, 'guardar la plantilla');
});

test('marcar portero y quitar un jugador', async ({ page }) => {
  await pegarLista(page);
  await pulsarDato(page, '[data-act="rGk"]', 1);
  await expect(app(page).locator('summary', { hasText: 'Plantilla' })).toContainText('2 porteros');
  await pulsarDato(page, '[data-act="rDel"]');
  await expect(app(page).locator('summary', { hasText: 'Plantilla' })).toContainText('7 jugadores');
});

test('la sesión muestra la asistencia, se puede marcar una ausencia y rehacer grupos', async ({ page }) => {
  await pegarLista(page);
  await pulsarDato(page, '[data-act="open"]');
  const asistencia = app(page).locator('details.asis');
  await expect(asistencia.locator('summary')).toContainText('7 de campo · 1 portero');
  await asistencia.locator('summary').click();
  await expect(asistencia).toContainText('Bruno I.');
  await asistencia.locator('select').nth(1).selectOption({ label: 'Ausente' });
  await expect(asistencia.locator('summary')).toContainText('6 de campo · 1 portero');
  await expect(app(page)).toContainText('Hoy, con la asistencia');
  await pulsarDato(page, '[data-act="mix"]');
  await esperaGuardado(page, (r) => r.tabla === 'docs' && /sesiones\//.test(r.valor.path) && JSON.stringify(r.valor.data).includes('"mix":'), 'guardar los grupos rehechos');
});

test('añadir un jugador de fuera a la sesión', async ({ page }) => {
  await pegarLista(page);
  await pulsarDato(page, '[data-act="open"]');
  await app(page).locator('details.asis summary').click();
  await page.locator('#exn').fill('Invitado Inventado');
  await pulsarDato(page, '[data-act="addExtra"]');
  await expect(app(page)).toContainText('Invitado I.');
  await pulsarDato(page, '[data-act="rmExtra"]');
  await expect(app(page)).not.toContainText('Invitado I.');
});
