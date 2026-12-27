import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  globalSetup: './src/support/esperarApi.ts',
  timeout: 60_000,

  fullyParallel: true,
  // Limite baixo de propósito: o site online é compartilhado com outras pessoas.
  workers: 4,
  // O site online reinicia sozinho. Uma nova tentativa absorve o reinício e aparece no relatório.
  retries: 1,
  forbidOnly: !!process.env.CI,

  reporter: [['list'], ['html', { open: 'never' }]],

  use: {
    baseURL: process.env.BASE_URL ?? 'https://restful-booker.herokuapp.com',
    extraHTTPHeaders: { Accept: 'application/json' },
    trace: 'retain-on-failure',
  },
});
