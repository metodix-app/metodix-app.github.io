// Sesiones de entrenamiento: abrir, revisar tareas, confirmar, valorar y descargar la chuleta.
import { test, expect, abrir, app, abrirEquipo, pulsarDato, esperaGuardado, docGuardado } from './ayuda.js';

const sesionGuardada = docGuardado(/sesiones\//);

async function abrirSesion(page) {
  await abrir(page);
  await abrirEquipo(page);
  await pulsarDato(page, '[data-act="open"]');
  await expect(page.getByRole('heading', { name: 'Lunes, 14 de diciembre' })).toBeVisible();
}

test('la sesión muestra sus ejercicios con acciones', async ({ page }) => {
  await abrirSesion(page);
  await expect(page.locator('[data-act="accept"]').first()).toBeVisible();
  expect(await page.locator('[data-act="accept"]').count()).toBeGreaterThanOrEqual(4);
  await expect(app(page)).toContainText('inventad');
  await expect(page.locator('[data-act="confirm"]')).toBeAttached();
});

test('aceptar un ejercicio lo marca y se guarda', async ({ page }) => {
  await abrirSesion(page);
  const antes = await page.locator('[data-act="accept"]').count();
  await pulsarDato(page, '[data-act="accept"]');
  await esperaGuardado(page, sesionGuardada, 'guardar la sesión');
  await expect(page.locator('[data-act="accept"]')).toHaveCount(antes - 1);
});

test('cambiar un ejercicio muestra alternativas y aplica la elegida', async ({ page }) => {
  await abrirSesion(page);
  await pulsarDato(page, '[data-act="swap"]');
  const opcion = page.locator('[data-act="pickSwap"]').first();
  await expect(opcion).toBeVisible();
  const elegido = (await opcion.innerText()).match(/[A-ZÁÉÍÓÚ][a-záéíóúñ ]+ inventad[oa] \d/)[0];
  await pulsarDato(page, '[data-act="pickSwap"]');
  await expect(page.locator('[data-act="pickSwap"]')).toHaveCount(0);
  await expect(app(page)).toContainText(elegido);
  await esperaGuardado(page, sesionGuardada, 'guardar la sesión');
});

test('editar un ejercicio guarda los cambios', async ({ page }) => {
  await abrirSesion(page);
  await pulsarDato(page, '[data-act="edit"]');
  await page.locator('#e-n').fill('Ejercicio cambiado en la prueba');
  await page.locator('#e-d').fill('12');
  await pulsarDato(page, '[data-act="saveEdit"]');
  await expect(page.locator('#e-n')).toHaveCount(0);
  await expect(app(page)).toContainText('Ejercicio cambiado en la prueba');
  await esperaGuardado(page, sesionGuardada, 'guardar la sesión');
});

test('cancelar la edición no cambia nada', async ({ page }) => {
  await abrirSesion(page);
  await pulsarDato(page, '[data-act="edit"]');
  await page.locator('#e-n').fill('No debería guardarse');
  await pulsarDato(page, '[data-act="cancelEdit"]');
  await expect(page.locator('#e-n')).toHaveCount(0);
  await expect(app(page)).not.toContainText('No debería guardarse');
});

test('quitar un ejercicio lo elimina de la sesión', async ({ page }) => {
  await abrirSesion(page);
  const antes = await page.locator('[data-act="remove"]').count();
  await pulsarDato(page, '[data-act="remove"]');
  await expect(page.locator('[data-act="remove"]')).toHaveCount(antes - 1);
});

test('añadir un ejercicio del banco', async ({ page }) => {
  await abrirSesion(page);
  const antes = await page.locator('[data-act="remove"]').count();
  await pulsarDato(page, '[data-act="addTask"]');
  await expect(page.locator('[data-act="pickAdd"]').first()).toBeVisible();
  await pulsarDato(page, '[data-act="pickAdd"]');
  await expect(page.locator('[data-act="remove"]')).toHaveCount(antes + 1);
});

test('cambiar el tipo de sesión rehace el borrador', async ({ page }) => {
  await abrirSesion(page);
  await pulsarDato(page, '[data-act="tipo"][data-v="pre"]');
  await expect(page.locator('[data-act="tipo"][data-v="pre"]')).toHaveAttribute('aria-pressed', 'true');
});

test('aceptar todos y confirmar permite valorar y descargar la chuleta', async ({ page }) => {
  await abrirSesion(page);
  await pulsarDato(page, '[data-act="acceptAll"]');
  await expect(page.locator('[data-act="accept"]')).toHaveCount(0);
  await pulsarDato(page, '[data-act="confirm"]');
  await expect(page.locator('[data-act="val"]').first()).toBeVisible();
  await esperaGuardado(page, (r) => sesionGuardada(r) && r.valor.data.confirmado, 'sesión confirmada');

  await pulsarDato(page, '[data-act="val"][data-v="4"]');
  await expect(page.locator('[data-act="val"][data-v="4"]').first()).toHaveAttribute('aria-pressed', 'true');
  await esperaGuardado(page, (r) => sesionGuardada(r) && JSON.stringify(r.valor.data).includes('"val":4'), 'guardar la valoración');

  const descarga = page.waitForEvent('download');
  await pulsarDato(page, '[data-act="pdf"]');
  expect((await descarga).suggestedFilename()).toMatch(/\.pdf$/);
});

test('las notas del entrenador se guardan', async ({ page }) => {
  await abrirSesion(page);
  await page.locator('#obs').fill('Nota inventada de la prueba');
  await page.locator('#obs').blur();
  await esperaGuardado(page, (r) => sesionGuardada(r) && JSON.stringify(r.valor.data).includes('Nota inventada'), 'guardar la nota');
});

test('crear un borrador para otro día', async ({ page }) => {
  await abrir(page);
  await abrirEquipo(page);
  await page.locator('#nd').fill('2026-12-18');
  await pulsarDato(page, '[data-act="newDay"]');
  await expect(page.getByRole('heading', { name: /18 de diciembre/ })).toBeVisible();
});

test('volver desde la sesión regresa al equipo', async ({ page }) => {
  await abrirSesion(page);
  await pulsarDato(page, '[data-act="home"]');
  await expect(page.getByRole('heading', { name: 'Alevín', exact: true })).toBeVisible();
});
