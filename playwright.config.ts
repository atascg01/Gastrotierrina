import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  reporter: 'line',
  use: { baseURL: 'http://localhost:4321', ...devices['Desktop Chrome'] },
  webServer: {
    command: 'npm run build && npm run preview -- --port 4321',
    port: 4321,
    reuseExistingServer: false,
    timeout: 180_000,
    env: { GT_CONTENIDO: './tests/fixtures/contenido', PUBLIC_WEB3FORMS_KEY: 'clave-de-prueba' },
  },
});
