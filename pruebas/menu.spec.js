// Menú «Mi cuenta»: clubes, apariencia, nombre, contraseña y salir.
import { test, expect, abrir, app, pulsarDato, esperaGuardado } from './ayuda.js';

async function abrirMenu(page) {
  await abrir(page);
  await pulsarDato(page, '[data-um="abrir"]');
  await expect(page.locator('#um-nom')).toBeVisible();
}

test('el menú muestra la cuenta y los clubes', async ({ page }) => {
  await abrirMenu(page);
  await expect(page.locator('#um-nom')).toHaveValue('Ana Prueba');
  await expect(page.locator('[data-um="club"]')).toHaveCount(2);
});

test('cambiar a modo oscuro y volver a claro', async ({ page }) => {
  await abrirMenu(page);
  await pulsarDato(page, '[data-um="oscuro"]');
  await expect(page.locator('body')).toHaveClass(/oscuro/);
  expect(await page.evaluate(() => localStorage.getItem('metodix-tema'))).toBe('oscuro');
  await pulsarDato(page, '[data-um="claro"]');
  await expect(page.locator('body')).not.toHaveClass(/oscuro/);
});

test('cambiar el nombre', async ({ page }) => {
  await abrirMenu(page);
  await page.locator('#um-nom').fill('Ana Prueba Cambiada');
  await pulsarDato(page, '[data-um="nombre"]');
  await esperaGuardado(page, (r) => r.rpc === 'cambiar_nombre' && r.valor.n === 'Ana Prueba Cambiada', 'cambiar el nombre');
});

test('cambiar la contraseña', async ({ page }) => {
  await abrirMenu(page);
  await page.locator('#um-pass').fill('otra-contraseña-inventada');
  await pulsarDato(page, '[data-um="pass"]');
  await esperaGuardado(page, (r) => r.auth === 'updateUser', 'cambiar la contraseña');
});

test('unirse a otro club con un código', async ({ page }) => {
  await abrirMenu(page);
  await page.locator('#um-cod').fill('CODIGO-INVENTADO');
  await pulsarDato(page, '[data-um="unirse"]');
  await esperaGuardado(page, (r) => r.rpc === 'unirse_club' && r.valor.codigo === 'CODIGO-INVENTADO', 'unirse al club');
});

test('cambiar de club', async ({ page }) => {
  await abrirMenu(page);
  await pulsarDato(page, '[data-um="club"][data-id="c2"]');
  await expect.poll(() => page.evaluate(() => localStorage.getItem('metodix-club'))).toBe('c2');
});

test('salir de este club', async ({ page }) => {
  await abrirMenu(page);
  await pulsarDato(page, '[data-um="dejar"]');
  await esperaGuardado(page, (r) => r.rpc === 'salir_club', 'salir del club');
});

test('cerrar sesión', async ({ page }) => {
  await abrirMenu(page);
  await pulsarDato(page, '[data-acc="salir"]');
  await esperaGuardado(page, (r) => r.auth === 'signOut', 'cerrar sesión');
});

test('cerrar el menú', async ({ page }) => {
  await abrirMenu(page);
  await pulsarDato(page, '[data-um="cerrar"]');
  await expect(page.locator('#um-nom')).toBeHidden();
});
