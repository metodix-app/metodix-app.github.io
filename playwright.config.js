// Pruebas automáticas de Metodix (gratis, sin capturas). Ver README → «Pruebas».
import { defineConfig } from '@playwright/test';
const navegador = process.env.CHROME_PATH ? { launchOptions: { executablePath: process.env.CHROME_PATH } } : {};
export default defineConfig({
  testDir: 'pruebas',
  timeout: 20000,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: { baseURL: 'http://localhost:8810', ...navegador },
  webServer: { command: 'node pruebas/servidor.mjs', url: 'http://localhost:8810', reuseExistingServer: true },
  projects: [
    { name: 'movil', use: { viewport: { width: 390, height: 844 }, hasTouch: true } },
    { name: 'escritorio', use: { viewport: { width: 1280, height: 800 } } },
  ],
});
