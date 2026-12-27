import { defineConfig } from '@playwright/test';
import configuracaoOnline from './playwright.config';

/** Mesma suíte contra a API no Docker, sem nova tentativa: aqui uma falha é falha de verdade. */
export default defineConfig(configuracaoOnline, {
  retries: 0,
  use: { baseURL: 'http://localhost:3001' },
});
