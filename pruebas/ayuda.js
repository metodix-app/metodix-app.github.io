// Preparación común: Supabase simulado, sin fuentes externas, fecha fija y registro de errores.
import { test as base, expect } from '@playwright/test';
import fs from 'node:fs';
const SIMULADO = fs.readFileSync(new URL('./simulacion/supabase-simulado.js', import.meta.url), 'utf8');

export const test = base.extend({
  page: async ({ page }, use) => {
    page.errores = [];
    page.on('pageerror', e => page.errores.push(String(e)));
    page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) page.errores.push(m.text()); });
    await page.route('**/cdn.jsdelivr.net/**', r => /supabase/.test(r.request().url())
      ? r.fulfill({ status: 200, contentType: 'application/javascript', body: SIMULADO }) : r.abort());
    await page.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
    await page.clock.setFixedTime(new Date('2026-12-16T10:00:00'));
    await use(page);
  },
});

/** Abre la app (con sesión iniciada salvo que se pida lo contrario) y espera a que pinte. */
export async function abrir(page, { sinSesion = false } = {}) {
  await page.goto(sinSesion ? '/?sinsesion' : '/');
  await expect(page.locator('#app h1').first()).toBeVisible();
}

/** Pulsa un botón de la app por su texto. */
export async function pulsar(page, texto) {
  await page.locator('#app').getByRole('button', { name: texto }).first().click();
}

export { expect };
