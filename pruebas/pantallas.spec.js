// Pantallas más usadas: cada una abre, muestra su contenido y no da errores.
import { test, expect, abrir, pulsar } from './ayuda.js';

test.afterEach(async ({ page }) => {
  expect(page.errores, 'errores de JavaScript en la página').toEqual([]);
});

test('sin sesión se ve la pantalla de entrada', async ({ page }) => {
  await abrir(page, { sinSesion: true });
  await expect(page.getByRole('heading', { name: 'Entrar' })).toBeVisible();
  await expect(page.locator('#app').getByRole('button', { name: 'Crear cuenta' })).toBeVisible();
  await expect(page.locator('#app').getByRole('button', { name: 'He olvidado la contraseña' })).toBeVisible();
});

test('inicio muestra Coordinación y los equipos del club', async ({ page }) => {
  await abrir(page);
  await expect(page.locator('#app').getByRole('button', { name: 'Coordinación' })).toBeVisible();
  for (const equipo of ['Prebenjamín', 'Benjamín', 'Alevín', 'Infantil', 'Cadete', 'Juvenil'])
    await expect(page.locator('#app').getByRole('button', { name: equipo, exact: true })).toBeVisible();
});

test('Coordinación muestra sus apartados', async ({ page }) => {
  await abrir(page);
  await pulsar(page, 'Coordinación');
  for (const titulo of ['Entrenadores y accesos', 'Estado de la semana', 'Fichas de partido'])
    await expect(page.getByRole('heading', { name: titulo })).toBeVisible();
  await expect(page.locator('#app').getByRole('button', { name: 'Dar de alta y enviar correo' })).toBeVisible();
});

test('Coordinación permite cambiar de semana', async ({ page }) => {
  await abrir(page);
  await pulsar(page, 'Coordinación');
  await expect(page.locator('#app')).toContainText('Semana del 14 dic al 20 dic');
  await pulsar(page, 'Semana siguiente');
  await expect(page.locator('#app')).toContainText('Semana del 21 dic');
  await pulsar(page, 'Semana anterior');
  await expect(page.locator('#app')).toContainText('Semana del 14 dic al 20 dic');
});

test('un equipo muestra su semana, partidos y acciones', async ({ page }) => {
  await abrir(page);
  await page.locator('#app').getByRole('button', { name: 'Alevín', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Alevín' })).toBeVisible();
  await expect(page.locator('#app')).toContainText('Semana del 14 dic al 20 dic');
  await expect(page.locator('#app')).toContainText('Lunes · Compensatoria');
  await expect(page.locator('#app').getByRole('button', { name: /Partidos/ })).toBeVisible();
  await expect(page.locator('#app').getByRole('button', { name: 'Crear borrador' })).toBeVisible();
  await expect(page.locator('#app').getByRole('button', { name: 'Proponer un ejercicio' })).toBeVisible();
});

test('se abre una sesión del equipo', async ({ page }) => {
  await abrir(page);
  await page.locator('#app').getByRole('button', { name: 'Alevín', exact: true }).click();
  const antes = await page.locator('#app').innerText();
  await page.locator('#app').getByRole('button', { name: /Lunes · Compensatoria/ }).first().click();
  await expect.poll(() => page.locator('#app').innerText()).not.toBe(antes);
});

test('se abren los partidos del equipo', async ({ page }) => {
  await abrir(page);
  await page.locator('#app').getByRole('button', { name: 'Alevín', exact: true }).click();
  await pulsar(page, /Partidos/);
  await expect(page.locator('body')).toContainText('CD Inventado');
});

test('el modo oscuro se activa y se mantiene al recargar', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('metodix-tema', 'oscuro'));
  await abrir(page);
  await expect(page.locator('body')).toHaveClass(/oscuro/);
  const fondo = await page.evaluate(() => getComputedStyle(document.body).getPropertyValue('--bg').trim());
  expect(fondo).toBe('#0f1522');
});
