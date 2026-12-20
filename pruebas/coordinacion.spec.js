// Coordinación: accesos, altas, bajas, semana, planificación, días y banco de ejercicios.
import { test, expect, abrir, app, pulsar, pulsarDato, esperaGuardado, docGuardado, registro } from './ayuda.js';

async function abrirCoordinacion(page) {
  await abrir(page);
  await app(page).getByRole('button', { name: 'Coordinación', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Entrenadores y accesos' })).toBeVisible();
}

test.describe('entrenadores y accesos', () => {
  test('aprobar una solicitud de acceso', async ({ page }) => {
    await abrirCoordinacion(page);
    await expect(app(page)).toContainText('Marta Ficticia');
    await pulsarDato(page, '[data-act="solOk"][data-u="u3"]');
    await esperaGuardado(page, docGuardado(/^config\/asignaciones$/), 'guardar los accesos');
    const asig = (await registro(page)).filter(docGuardado(/^config\/asignaciones$/)).pop().valor.data;
    expect(asig.entrenadores.u3).toContain('cad');
  });

  test('rechazar una solicitud de acceso', async ({ page }) => {
    await abrirCoordinacion(page);
    await pulsarDato(page, '[data-act="solNo"][data-u="u3"]');
    await esperaGuardado(page, (r) => r.tabla === 'docs' && r.op === 'delete', 'borrar la solicitud');
    await expect(page.locator('[data-act="solOk"]')).toHaveCount(0);
  });

  test('dar acceso a otro equipo a un entrenador', async ({ page }) => {
    await abrirCoordinacion(page);
    await page.locator('[data-act="asigT"][data-u="u2"][data-t="inf"]').check();
    await esperaGuardado(page, (r) => docGuardado(/^config\/asignaciones$/)(r) && r.valor.data.entrenadores.u2.includes('inf'), 'guardar el nuevo acceso');
  });

  test('dar de alta a un entrenador y enviarle el correo', async ({ page }) => {
    await abrirCoordinacion(page);
    await page.locator('#inv-nombre').fill('Entrenador Inventado');
    await page.locator('#inv-email').fill('nuevo@ejemplo.com');
    await page.locator('#inv-eq').selectOption({ label: 'Cadete' });
    await pulsarDato(page, '[data-inv="enviar"]');
    await esperaGuardado(page, (r) => r.tabla === 'invitaciones' && JSON.stringify(r.valor).includes('nuevo@ejemplo.com'), 'guardar la invitación');
    await esperaGuardado(page, (r) => r.auth === 'signInWithOtp', 'enviar el correo de acceso');
  });

  test('reenviar y anular una invitación pendiente', async ({ page }) => {
    await abrirCoordinacion(page);
    await pulsarDato(page, '[data-inv="reenviar"]');
    await esperaGuardado(page, (r) => r.auth === 'signInWithOtp', 'reenviar el correo');
    await pulsarDato(page, '[data-inv="borrar"]');
    await esperaGuardado(page, (r) => r.tabla === 'invitaciones' && r.op === 'delete', 'anular la invitación');
  });

  test('dar de baja a un entrenador con 30 días', async ({ page }) => {
    await abrirCoordinacion(page);
    await pulsarDato(page, '[data-bj="abrir"][data-u="u2"]');
    await expect(page.getByRole('heading', { name: 'Dar de baja a Luis Ejemplo' })).toBeVisible();
    await pulsarDato(page, '[data-bj="modo"][data-v="30dias"]');
    await pulsarDato(page, '[data-bj="confirmar"]');
    await esperaGuardado(page, (r) => r.rpc === 'dar_baja_entrenador' && r.valor.u === 'u2', 'dar de baja');
  });

  test('cancelar una baja vuelve sin hacer nada', async ({ page }) => {
    await abrirCoordinacion(page);
    await pulsarDato(page, '[data-bj="abrir"][data-u="u2"]');
    await pulsar(page, 'Cancelar', { exacto: true });
    expect((await registro(page)).some((r) => r.rpc === 'dar_baja_entrenador')).toBe(false);
  });
});

test.describe('semana y fichas', () => {
  test('estado de la semana lista las sesiones por confirmar', async ({ page }) => {
    await abrirCoordinacion(page);
    await expect(page.getByRole('heading', { name: 'Por confirmar' })).toBeVisible();
    expect(await page.locator('[data-act="open"]').count()).toBeGreaterThan(5);
    await pulsarDato(page, '[data-act="open"]');
    await expect(page.locator('[data-act="home"]').first()).toBeVisible();
  });

  test('las fichas de partido cerradas se pueden abrir', async ({ page }) => {
    await abrirCoordinacion(page);
    await expect(app(page)).toContainText('CF Ficticio');
    await pulsarDato(page, '[data-pt="abrir"][data-id="p2"]');
    await expect(app(page)).toContainText('Rival inventado');
  });
});

test.describe('planificación y días', () => {
  test('editar la planificación y guardarla', async ({ page }) => {
    await abrirCoordinacion(page);
    await pulsarDato(page, '[data-pl="editar"]');
    const antes = await page.locator('[data-pl="quitar"]').count();
    await pulsarDato(page, '[data-pl="anadir"]');
    await expect(page.locator('[data-pl="quitar"]')).toHaveCount(antes + 1);
    await page.locator('input[placeholder="Qué se trabaja en este mesociclo"]').last().fill('Mesociclo inventado');
    await pulsarDato(page, '[data-pl="quitar"]', 0);
    await pulsarDato(page, '[data-pl="guardar"]');
    await esperaGuardado(page, (r) => docGuardado(/^config\/club$/)(r) && JSON.stringify(r.valor.data.mesos).includes('Mesociclo inventado'), 'guardar la planificación');
  });

  test('cancelar la edición de la planificación', async ({ page }) => {
    await abrirCoordinacion(page);
    await pulsarDato(page, '[data-pl="editar"]');
    await pulsarDato(page, '[data-pl="cancelar"]');
    await expect(page.locator('[data-pl="guardar"]')).toHaveCount(0);
  });

  test('cambiar los días de entrenamiento de un equipo', async ({ page }) => {
    await abrirCoordinacion(page);
    await page.locator('[data-act="day"][data-t="ale"][data-d="5"]').check();
    await esperaGuardado(page, docGuardado(/^config\/equipos$/), 'guardar los días');
  });
});

test.describe('banco de ejercicios', () => {
  test('los filtros por etapa, parte y modalidad funcionan', async ({ page }) => {
    await abrirCoordinacion(page);
    await expect(page.getByRole('heading', { name: 'Banco de ejercicios' }).first()).toBeVisible();
    const banco = app(page);
    await pulsarDato(page, '[data-act="fs"][data-e="cal"]');
    await expect(page.locator('[data-act="fs"][data-e="cal"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(banco).toContainText('Vuelta a la calma inventada 1');
    await expect(banco).not.toContainText('Rondo inventado 1');
    await pulsarDato(page, '[data-act="fe"][data-e="ren"]');
    await expect(page.locator('[data-act="fe"][data-e="ren"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(banco).toContainText('3 ejercicios.');
    await pulsarDato(page, '[data-act="fm"][data-e="sala"]');
    await expect(page.locator('[data-act="fm"][data-e="sala"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(banco).toContainText('0 ejercicios.'); // los inventados sirven para «sala y campo», no «solo sala»
    await pulsarDato(page, '[data-act="fs"][data-e="todas"]');
    await pulsarDato(page, '[data-act="fm"][data-e="todas"]');
    await expect(banco).toContainText('18 ejercicios.');
  });

  test('descargar todas las sesiones', async ({ page }) => {
    await abrirCoordinacion(page);
    const descarga = page.waitForEvent('download');
    await pulsarDato(page, '[data-act="export"]');
    expect((await descarga).suggestedFilename()).toMatch(/\.(json|txt|js)$/);
  });
});
