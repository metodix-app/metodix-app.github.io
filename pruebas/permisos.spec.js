// Qué ve cada perfil: entrenador, coordinador, administrador, entrenador de baja y club sin planificación.
import { test, expect, abrir, app, pulsarDato } from './ayuda.js';

const chip = (page, r) => page.locator(`[data-act="role"][data-r="${r}"]`);

test('el entrenador solo ve su equipo, sin Coordinación ni administración', async ({ page }) => {
  await abrir(page, { como: 'entrenador' });
  await expect(page.getByRole('heading', { name: 'Alevín', exact: true })).toBeVisible();
  await expect(chip(page, 'coord')).toHaveCount(0);
  await expect(chip(page, 'admin')).toHaveCount(0);
  await expect(chip(page, 'inf')).toHaveCount(0);
  await expect(page.locator('[data-bj="abrir"]')).toHaveCount(0);
  await expect(page.locator('[data-adm]')).toHaveCount(0);
});

test('el entrenador ve «Proponer un ejercicio» pero no la revisión de propuestas', async ({ page }) => {
  await abrir(page, { como: 'entrenador' });
  await expect(page.locator('[data-prop="nueva"]')).toBeVisible();
  await expect(page.locator('[data-adm="comun"], [data-adm="publicar"]')).toHaveCount(0);
});

test('el coordinador ve Coordinación y todos los equipos, pero no la administración', async ({ page }) => {
  await abrir(page);
  await expect(chip(page, 'coord')).toBeVisible();
  for (const r of ['pbj', 'bjm', 'ale', 'inf', 'cad', 'juv']) await expect(chip(page, r)).toBeVisible();
  await expect(chip(page, 'admin')).toHaveCount(0);
});

test('el administrador ve además el panel de Metodix', async ({ page }) => {
  await abrir(page, { como: 'admin' });
  await expect(chip(page, 'admin')).toBeVisible();
});

test('el entrenador de baja solo puede ver y descargar sus fichas', async ({ page }) => {
  await abrir(page, { como: 'baja' });
  await expect(page.getByRole('heading', { name: /está de baja/ })).toBeVisible();
  await expect(page.locator('[data-act="open"]')).toHaveCount(0);
  await expect(page.locator('[data-prop="nueva"]')).toHaveCount(0);
  const una = page.waitForEvent('download');
  await pulsarDato(page, '[data-bj="pdf"][data-id="p2"]');
  expect((await una).suggestedFilename()).toBe('Ficha_p2.pdf');
  const todas = page.waitForEvent('download');
  await pulsarDato(page, '[data-bj="pdfTodo"]');
  expect((await todas).suggestedFilename()).toMatch(/^Mis_fichas_.*\.pdf$/);
});

test('un club sin planificación no ve borradores de sesiones', async ({ page }) => {
  await abrir(page, { como: 'sinplan' });
  await app(page).getByRole('button', { name: 'Alevín', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Alevín', exact: true })).toBeVisible();
  await expect(page.locator('[data-act="open"]')).toHaveCount(0);
  await expect(page.locator('[data-act="newDay"]')).toHaveCount(0);
  await expect(page.locator('[data-fp="lista"]')).toBeVisible(); // partidos sí
  await expect(app(page)).toContainText('Plantilla'); // plantilla sí
});

test('un club sin planificación puede diseñarla desde Coordinación', async ({ page }) => {
  await abrir(page, { como: 'sinplan' });
  await app(page).getByRole('button', { name: 'Coordinación', exact: true }).click();
  await expect(page.locator('[data-pl="nueva"]')).toBeVisible();
  await expect(page.locator('[data-pl="modelo"]')).toBeVisible();
  await pulsarDato(page, '[data-pl="modelo"]');
  await expect(page.locator('[data-pl="guardar"]')).toBeVisible();
});
