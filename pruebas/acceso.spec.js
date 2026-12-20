// Pantalla de entrada: entrar, crear cuenta y recuperar contraseña (correos inventados).
import { test, expect, abrir, app, pulsarDato, esperaGuardado } from './ayuda.js';

test('entrar con correo y contraseña', async ({ page }) => {
  await abrir(page, { sinSesion: true });
  await page.locator('#ac-email').fill('ana@ejemplo.com');
  await page.locator('#ac-pass').fill('contraseña-inventada');
  await app(page).getByRole('button', { name: 'Entrar', exact: true }).click();
  await esperaGuardado(page, (r) => r.auth === 'signInWithPassword' && r.valor.email === 'ana@ejemplo.com', 'intentar entrar');
});

test('crear cuenta con código de club', async ({ page }) => {
  await abrir(page, { sinSesion: true });
  await pulsarDato(page, '[data-acc="registro"]');
  await expect(page.getByRole('heading', { name: 'Crear cuenta' })).toBeVisible();
  await page.locator('#ac-nombre').fill('Entrenador Inventado');
  await page.locator('#ac-codigo').fill('ENTR-PRUEBA');
  await page.locator('#ac-email').fill('nuevo@ejemplo.com');
  await page.locator('#ac-pass').fill('contraseña-inventada');
  await app(page).getByRole('button', { name: 'Crear cuenta', exact: true }).click();
  await esperaGuardado(page, (r) => r.auth === 'signUp' && r.valor.email === 'nuevo@ejemplo.com', 'crear la cuenta');
});

test('recuperar la contraseña', async ({ page }) => {
  await abrir(page, { sinSesion: true });
  await pulsarDato(page, '[data-acc="olvido"]');
  await expect(page.getByRole('heading', { name: 'Recuperar contraseña' })).toBeVisible();
  await page.locator('#ac-email').fill('ana@ejemplo.com');
  await app(page).locator('form button[type="submit"], form button:not([data-acc])').first().click();
  await esperaGuardado(page, (r) => r.auth === 'resetPasswordForEmail', 'enviar el correo de recuperación');
});

test('volver de crear cuenta a entrar', async ({ page }) => {
  await abrir(page, { sinSesion: true });
  await pulsarDato(page, '[data-acc="registro"]');
  await pulsarDato(page, '[data-acc="entrar"]');
  await expect(page.getByRole('heading', { name: 'Entrar' })).toBeVisible();
});
