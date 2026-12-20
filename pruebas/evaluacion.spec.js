// Evaluación individual de jugadores (0 a 10), con nombres inventados.
import { test, expect, abrir, app, abrirEquipo, pulsarDato, esperaGuardado, crearPlantilla } from './ayuda.js';

const evaluacionGuardada = (r) => r.tabla === 'docs' && r.op === 'upsert' && /evaluaciones\//.test(r.valor.path);

async function abrirJugador(page) {
  await abrir(page);
  await abrirEquipo(page);
  await crearPlantilla(page);
  await app(page).locator('summary', { hasText: 'Evaluación individual' }).click();
  await expect(app(page).locator('summary', { hasText: 'Evaluación individual' })).toContainText('0 de 8 evaluados');
  await pulsarDato(page, '[data-ev="ver"]');
  await expect(page.getByRole('heading', { name: /Alba Inventada/i })).toBeVisible();
}

async function evaluar(page, nota = '7') {
  await pulsarDato(page, '[data-ev="nueva"]');
  await expect(page.locator('#ev-fecha')).toBeVisible();
  const aspectos = await page.locator('[data-ev="nota"][data-n="0"]').evaluateAll((els) => els.map((e) => e.dataset.asp));
  for (const asp of aspectos.slice(0, 4)) await pulsarDato(page, `[data-ev="nota"][data-asp="${asp}"][data-n="${nota}"]`);
  await pulsarDato(page, '[data-ev="na"]', 4);
  await pulsarDato(page, '[data-ev="guardar"]');
  await expect(page.locator('[data-ev="pick"]').first()).toBeVisible();
}

test('crear una evaluación y verla guardada', async ({ page }) => {
  await abrirJugador(page);
  await evaluar(page, '7');
  await esperaGuardado(page, evaluacionGuardada, 'guardar la evaluación');
  await expect(page.getByRole('heading', { name: 'Áreas' })).toBeVisible();
  await expect(app(page)).toContainText('16 dic 2026');
});

test('cancelar una evaluación no guarda nada', async ({ page }) => {
  await abrirJugador(page);
  await pulsarDato(page, '[data-ev="nueva"]');
  await pulsarDato(page, '[data-ev="nota"][data-n="5"]');
  await pulsarDato(page, '[data-ev="cancelar"]');
  await expect(page.locator('[data-ev="pick"]')).toHaveCount(0);
});

test('editar y eliminar una evaluación', async ({ page }) => {
  await abrirJugador(page);
  await evaluar(page, '6');
  await pulsarDato(page, '[data-ev="editar"]');
  await expect(page.locator('#ev-fecha')).toBeVisible();
  await pulsarDato(page, '[data-ev="nota"][data-n="9"]');
  await pulsarDato(page, '[data-ev="guardar"]');
  await expect(page.locator('[data-ev="pick"]')).toHaveCount(1);
  await pulsarDato(page, '[data-ev="borrar"]'); // primer toque: pide confirmación
  await expect(page.locator('[data-ev="pick"]')).toHaveCount(1);
  await pulsarDato(page, '[data-ev="borrar"]'); // segundo toque: elimina
  await expect(page.locator('[data-ev="pick"]')).toHaveCount(0);
  await esperaGuardado(page, (r) => r.tabla === 'docs' && r.op === 'delete', 'borrar la evaluación');
});

test('la tabla del equipo muestra a los jugadores evaluados', async ({ page }) => {
  await abrirJugador(page);
  await evaluar(page, '8');
  await pulsarDato(page, '[data-ev="volver"]');
  await app(page).locator('summary', { hasText: 'Evaluación individual' }).click();
  await expect(app(page).locator('summary', { hasText: 'Evaluación individual' })).toContainText('1 de 8 evaluados');
  await pulsarDato(page, '[data-ev="tabla"]');
  await expect(app(page)).toContainText('Alba Inventada');
  await expect(app(page)).toContainText('Media del equipo');
  await pulsarDato(page, '[data-ev="volverHome"]');
  await expect(page.getByRole('heading', { name: 'Alevín', exact: true })).toBeVisible();
});
