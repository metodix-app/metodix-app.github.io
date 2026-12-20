// Propuestas de ejercicios: el entrenador propone y ve las suyas (la revisión es del administrador).
import { test, expect, abrir, app, pulsarDato, esperaGuardado } from './ayuda.js';

const propuestaGuardada = (r) => r.tabla === 'docs' && r.op === 'upsert' && /^cuentas\/u2\/propuestas\//.test(r.valor.path);

async function abrirFormulario(page) {
  await abrir(page, { como: 'entrenador' });
  await pulsarDato(page, '[data-prop="nueva"]');
  await expect(page.locator('#pf-nombre')).toBeVisible();
}

test('el entrenador ve sus propuestas anteriores', async ({ page }) => {
  await abrir(page, { como: 'entrenador' });
  await pulsarDato(page, '[data-prop="nueva"]');
  await expect(page.locator('[data-prop="ver"]')).toHaveCount(1);
});

test('proponer un ejercicio nuevo lo envía a coordinación', async ({ page }) => {
  await abrirFormulario(page);
  await page.locator('#pf-nombre').fill('Rondo inventado 5x2');
  await page.locator('#pf-equipo').selectOption({ label: 'Alevín' });
  await page.locator('#pf-modalidad').selectOption({ label: 'Campo' });
  await page.locator('#pf-duracion').fill('15');
  await page.locator('#pf-contenido').fill('pase y movimiento');
  await page.locator('#pf-objetivo').fill('Objetivo inventado');
  await page.locator('#pf-espacio').fill('20 × 15 m');
  await page.locator('#pf-jugadores').fill('5 contra 2');
  await page.locator('#pf-desarrollo').fill('Desarrollo inventado');
  await pulsarDato(page, '[data-prop="guardar"]');
  await esperaGuardado(page, (r) => propuestaGuardada(r) && r.valor.data.nombre === 'Rondo inventado 5x2', 'guardar la propuesta');
});

test('sin nombre no deja enviar la propuesta', async ({ page }) => {
  await abrirFormulario(page);
  await pulsarDato(page, '[data-prop="guardar"]');
  await expect(page.locator('#toast')).not.toBeEmpty();
  await expect(page.locator('#pf-nombre')).toBeVisible();
});

test('ver y editar una propuesta pendiente', async ({ page }) => {
  await abrirFormulario(page);
  await pulsarDato(page, '[data-prop="ver"]');
  await expect(page.locator('body')).toContainText('Rondo propuesto inventado');
  await pulsarDato(page, '[data-prop="cerrar"]');
  await pulsarDato(page, '[data-prop="nueva"]');
  await pulsarDato(page, '[data-prop="editar"]');
  await expect(page.locator('#pf-nombre')).toHaveValue('Rondo propuesto inventado');
  await page.locator('#pf-nombre').fill('Rondo propuesto y corregido');
  await pulsarDato(page, '[data-prop="guardar"]');
  await esperaGuardado(page, (r) => propuestaGuardada(r) && r.valor.data.nombre === 'Rondo propuesto y corregido', 'guardar los cambios');
});

test('cerrar la ventana sin enviar', async ({ page }) => {
  await abrirFormulario(page);
  await pulsarDato(page, '[data-prop="cerrar"]');
  await expect(page.locator('#pf-nombre')).toBeHidden();
});
