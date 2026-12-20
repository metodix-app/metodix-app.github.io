// Partidos y ficha de partido (rival inventado: «CD Inventado»).
import { test, expect, abrir, app, abrirEquipo, pulsarDato, esperaGuardado, docGuardado, registro } from './ayuda.js';

const fichaGuardada = (r) => r.tabla === 'fichas_partido' && r.op === 'upsert';

async function abrirPartidos(page, opciones) {
  await abrir(page, opciones);
  await abrirEquipo(page);
  await pulsarDato(page, '[data-fp="lista"]');
  await expect(page.getByRole('heading', { name: 'Partidos' })).toBeVisible();
}

async function abrirFicha(page, opciones) {
  await abrirPartidos(page, opciones);
  await pulsarDato(page, '[data-pt="abrir"][data-id="p1"]');
  await expect(page.getByRole('heading', { name: 'Club Prueba vs CD Inventado' })).toBeVisible();
}

test('la lista muestra los partidos del equipo', async ({ page }) => {
  await abrirPartidos(page);
  await expect(page.locator('[data-pt="abrir"]')).toHaveCount(2);
  await expect(app(page)).toContainText('CD Inventado');
});

test('crear un partido nuevo con un rival que ya existe', async ({ page }) => {
  await abrirPartidos(page);
  await pulsarDato(page, '[data-fp="nuevo"]');
  await page.locator('#nf-r').selectOption('CD Inventado');
  await page.locator('#nf-f').fill('2026-12-19');
  await page.locator('#nf-h').fill('10:30');
  await page.locator('#nf-t').selectOption('Copa');
  await page.locator('#nf-l').selectOption('Visitante');
  await pulsarDato(page, '[data-fp="crear"]');
  await esperaGuardado(page, docGuardado(/^partidos\//), 'guardar el partido');
  const guardado = (await registro(page)).filter(docGuardado(/^partidos\//)).pop().valor.data;
  expect(guardado).toMatchObject({ equipo: 'ale', rival: 'CD Inventado', fecha: '2026-12-19' });
});

test('crear un partido con un rival nuevo', async ({ page }) => {
  await abrirPartidos(page);
  await pulsarDato(page, '[data-fp="nuevo"]');
  await page.locator('#nf-r').selectOption('__nuevo__');
  await page.locator('#nf-r-n').fill('UD Imaginaria');
  await pulsarDato(page, '[data-fp="crear"]');
  await esperaGuardado(page, (r) => docGuardado(/^partidos\//)(r) && r.valor.data.rival === 'UD Imaginaria', 'guardar el partido');
});

test('sin rival no deja crear el partido', async ({ page }) => {
  await abrirPartidos(page);
  await pulsarDato(page, '[data-fp="nuevo"]');
  await pulsarDato(page, '[data-fp="crear"]');
  await expect(page.locator('#toast')).toContainText('Pon el rival y la fecha');
  await pulsarDato(page, '[data-fp="nuevoNo"]');
  await expect(page.locator('#nf-r')).toHaveCount(0);
});

test('rellenar y guardar la ficha del partido', async ({ page }) => {
  await abrirFicha(page);
  await page.locator('#fd-sp').selectOption('1-4-3-3');
  await page.locator('#fd-gf').fill('3');
  await page.locator('#fd-gc').fill('1');
  await pulsarDato(page, '[data-fp="anadir"][data-l="goles"]');
  await pulsarDato(page, '[data-fp="anadir"][data-l="cambios"]');
  await pulsarDato(page, '[data-fp="nota"][data-k="ao"][data-n="4"]');
  await page.locator('#ff-ao').fill('Llegadas inventadas');
  await page.locator('#fd-rival-txt').fill('Rival inventado muy presionante');
  await pulsarDato(page, '[data-fp="anadir"][data-l="mas"]');
  await page.locator('#fd-apuntes').fill('Apunte privado inventado');
  await pulsarDato(page, '[data-fp="guardar"]');
  await esperaGuardado(page, fichaGuardada, 'guardar la ficha');
  await esperaGuardado(page, (r) => r.tabla === 'apuntes_privados' && r.op === 'upsert', 'guardar los apuntes privados');
  const fila = (await registro(page)).filter(fichaGuardada).pop().valor;
  expect(JSON.stringify(fila)).toContain('Rival inventado muy presionante');
  expect(JSON.stringify(fila)).not.toContain('Apunte privado inventado'); // los apuntes privados van aparte
});

test('quitar una fila añadida de la ficha', async ({ page }) => {
  await abrirFicha(page);
  await pulsarDato(page, '[data-fp="anadir"][data-l="goles"]');
  await expect(page.locator('[data-fp="quitar"]')).toHaveCount(1);
  await pulsarDato(page, '[data-fp="quitar"]');
  await expect(page.locator('[data-fp="quitar"]')).toHaveCount(0);
});

test('cerrar la ficha la deja en modo lectura y se puede reabrir', async ({ page }) => {
  await abrirFicha(page);
  await page.locator('#fd-gf').fill('2');
  await page.locator('#fd-gc').fill('2');
  await pulsarDato(page, '[data-fp="cerrar"]');
  await esperaGuardado(page, (r) => fichaGuardada(r) && r.valor.estado === 'cerrada', 'cerrar la ficha');
  await expect(page.locator('#fd-gf')).toHaveCount(0);
  await expect(page.locator('[data-fp="reabrir"]')).toBeVisible();
  await pulsarDato(page, '[data-fp="reabrir"]');
  await expect(page.locator('#fd-gf')).toBeVisible();
});

test('coordinación ve la ficha cerrada de un entrenador y le comenta por correo', async ({ page }) => {
  await abrirPartidos(page);
  await pulsarDato(page, '[data-pt="abrir"][data-id="p2"]');
  await expect(app(page)).toContainText('Rival inventado');
  await expect(page.locator('#fd-gf')).toHaveCount(0); // no puede editar la ficha de otro
  await pulsarDato(page, '[data-fp="comentar"]');
  await page.locator('#fp-com').fill('Comentario inventado de coordinación');
  await pulsarDato(page, '[data-fp="enviarCom"]');
  await esperaGuardado(page, (r) => r.funcion === 'comentar-ficha', 'enviar el comentario por correo');
});

test('cancelar el comentario', async ({ page }) => {
  await abrirPartidos(page);
  await pulsarDato(page, '[data-pt="abrir"][data-id="p2"]');
  await pulsarDato(page, '[data-fp="comentar"]');
  await pulsarDato(page, '[data-fp="comentarNo"]');
  await expect(page.locator('#fp-com')).toHaveCount(0);
});

test('volver de la ficha a la lista de partidos', async ({ page }) => {
  await abrirFicha(page);
  await pulsarDato(page, '[data-fp="lista"]');
  await expect(page.getByRole('heading', { name: 'Partidos' })).toBeVisible();
});
