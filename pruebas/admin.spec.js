// Panel de administración de Metodix (solo lo ve el administrador).
import { test, expect, abrir, app, pulsarDato, esperaGuardado } from './ayuda.js';

async function abrirAdmin(page) {
  await abrir(page, { como: 'admin' });
  await pulsarDato(page, '[data-act="role"][data-r="admin"]');
  await expect(page.getByRole('heading', { name: 'Propuestas de ejercicios' })).toBeVisible();
  await expect(page.locator('[data-adm="nuevoClub"]')).toBeVisible();
}

test('el panel muestra propuestas, ejercicios por publicar y clubes', async ({ page }) => {
  await abrirAdmin(page);
  await expect(app(page)).toContainText('Rondo propuesto inventado');
  await expect(app(page)).toContainText('Ejercicio en revisión inventado');
  await expect(app(page)).toContainText('COORD-PRUEBA');
});

test('ver la ficha de una propuesta', async ({ page }) => {
  await abrirAdmin(page);
  await pulsarDato(page, '[data-adm="ver"]');
  await expect(page.locator('body')).toContainText('Objetivo inventado');
});

for (const [boton, estado] of [['comun', 'aprobada'], ['club', 'aprobada'], ['rechazar', 'rechazada']]) {
  test(`propuesta: ${boton}`, async ({ page }) => {
    await abrirAdmin(page);
    await pulsarDato(page, `[data-adm="${boton}"][data-p="cuentas/u2/propuestas/pr1"]`);
    await esperaGuardado(page, (r) => r.rpc === 'admin_guardar_propuesta' && JSON.stringify(r.valor).includes(estado), 'guardar la decisión');
  });
}

test('publicar un ejercicio preparado', async ({ page }) => {
  await abrirAdmin(page);
  await pulsarDato(page, '[data-adm="publicar"]');
  await esperaGuardado(page, (r) => r.tabla === 'ejercicios' && r.op === 'update' && r.valor.estado === 'publicado', 'publicar');
});

test('descartar un ejercicio preparado', async ({ page }) => {
  await abrirAdmin(page);
  await pulsarDato(page, '[data-adm="descartar"]');
  await esperaGuardado(page, (r) => r.tabla === 'ejercicios' && r.op === 'delete', 'descartar');
});

test('dar de alta un club', async ({ page }) => {
  await abrirAdmin(page);
  await pulsarDato(page, '[data-adm="nuevoClub"]');
  await page.locator('#ac-cn').fill('Club Inventado Nuevo');
  await pulsarDato(page, '[data-adm="addEq"]');
  await pulsarDato(page, '[data-adm="quitaEq"]', 0);
  await pulsarDato(page, '[data-adm="guardaClub"]');
  await esperaGuardado(page, (r) => r.rpc === 'admin_guardar_club' && JSON.stringify(r.valor).includes('Club Inventado Nuevo'), 'guardar el club');
});

test('editar un club y cancelar', async ({ page }) => {
  await abrirAdmin(page);
  await pulsarDato(page, '[data-adm="editaClub"]');
  await expect(page.locator('#ac-cn')).toHaveValue('Club Prueba');
  await pulsarDato(page, '[data-adm="cancelaClub"]');
  await expect(page.locator('#ac-cn')).toHaveCount(0);
});
