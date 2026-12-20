// Preparación común de las pruebas: Supabase simulado, PDF simulado, sin fuentes externas,
// fecha fija (miércoles 16 de diciembre de 2026) y registro de errores de la página.
import { test as base, expect } from '@playwright/test';
import fs from 'node:fs';

const SIMULADO = fs.readFileSync(new URL('./simulacion/supabase-simulado.js', import.meta.url), 'utf8');
const PDF_SIMULADO = fs.readFileSync(new URL('./simulacion/jspdf-simulado.js', import.meta.url), 'utf8');

export const test = base.extend({
  page: async ({ page }, use) => {
    page.errores = [];
    page.on('pageerror', (e) => page.errores.push(String(e)));
    page.on('console', (m) => {
      if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) page.errores.push(m.text());
    });
    page.on('dialog', (d) => d.accept()); // confirmaciones de «¿Seguro?»: se aceptan
    await page.route('**/cdn.jsdelivr.net/**', (r) =>
      /supabase/.test(r.request().url())
        ? r.fulfill({ status: 200, contentType: 'application/javascript', body: SIMULADO })
        : r.abort(),
    );
    await page.route('**/cdnjs.cloudflare.com/**', (r) =>
      /jspdf/.test(r.request().url())
        ? r.fulfill({ status: 200, contentType: 'application/javascript', body: PDF_SIMULADO })
        : r.abort(),
    );
    await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
    await page.clock.setFixedTime(new Date('2026-12-16T10:00:00'));
    await use(page);
    expect(page.errores, 'errores de JavaScript en la página').toEqual([]);
  },
});

/**
 * Abre la app. Opciones:
 *  como: 'coord' (por defecto), 'entrenador', 'admin', 'baja', 'sinplan'
 *  sinSesion: true para ver la pantalla de entrada
 *  oscuro: true para abrir en modo oscuro
 */
export async function abrir(page, { como, sinSesion = false, oscuro = false } = {}) {
  if (oscuro) await page.addInitScript(() => localStorage.setItem('metodix-tema', 'oscuro'));
  const q = new URLSearchParams();
  if (como) q.set('como', como);
  if (sinSesion) q.set('sinsesion', '');
  await page.goto('/' + (q.toString() ? '?' + q.toString().replace(/=$/, '') : ''));
  await expect(page.locator('#app h1, #app h2').first()).toBeVisible();
  await expect(page.locator('#app .loading')).toHaveCount(0);
}

/** Zona principal de la app. */
export const app = (page) => page.locator('#app');

/** Pulsa un botón por su nombre (texto o etiqueta accesible). */
export async function pulsar(page, nombre, { exacto = false } = {}) {
  await page.getByRole('button', { name: nombre, exact: exacto }).first().click();
}

/** Pulsa el primer elemento con ese atributo data-… (por ejemplo '[data-act="accept"]'). */
export async function pulsarDato(page, selector, n = 0) {
  const el = page.locator(selector).nth(n);
  await expect(el).toBeAttached();
  try {
    await el.click({ timeout: 2000 });
  } catch {
    await el.dispatchEvent('click'); // tapado por la barra fija de abajo en móvil
  }
}

/** Entra en un equipo desde el inicio. */
export async function abrirEquipo(page, nombre = 'Alevín') {
  await app(page).getByRole('button', { name: nombre, exact: true }).click();
  await expect(page.getByRole('heading', { name: nombre, exact: true })).toBeVisible();
}

/** Lo que la app ha guardado en el Supabase simulado. */
export async function registro(page) {
  try {
    return await page.evaluate(() => JSON.parse(sessionStorage.getItem('__registro') || '[]'));
  } catch {
    return []; // la página se está recargando
  }
}

/** Espera a que la app guarde algo que cumpla la condición. */
export async function esperaGuardado(page, condicion, descripcion = 'guardado') {
  await expect
    .poll(async () => (await registro(page)).some(condicion), { message: 'Se esperaba: ' + descripcion })
    .toBe(true);
}

/** Documento guardado en la tabla docs cuya ruta cumple el patrón. */
export const docGuardado = (patron) => (r) =>
  r.tabla === 'docs' && r.op === 'upsert' && patron.test(r.valor && r.valor.path);

export { expect };

/** Nombres inventados para la plantilla (la app ignora líneas que empiezan por «Jugador», «Nombre» o «Dorsal»). */
export const PLANTILLA_INVENTADA = ['1 Alba Inventada portero', '2 Bruno Inventado', '3 Carla Inventada', '4 Dario Inventado', '5 Elena Inventada', '6 Fabio Inventado', '7 Gala Inventada', '8 Hugo Inventado'];

/** Desde la pantalla del equipo, pega la plantilla inventada. */
export async function crearPlantilla(page, equipo = 'ale') {
  await app(page).locator('summary', { hasText: 'Plantilla' }).click();
  await app(page).locator('summary', { hasText: 'Pegar la lista completa' }).click();
  await page.locator('#pl-' + equipo).fill(PLANTILLA_INVENTADA.join('\n'));
  await pulsarDato(page, '[data-ev="pegar"]');
  await expect(app(page).locator('summary', { hasText: 'Plantilla' })).toContainText(PLANTILLA_INVENTADA.length + ' jugadores');
}
