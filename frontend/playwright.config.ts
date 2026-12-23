import { defineConfig } from '@playwright/test';
import path from 'node:path';

const baseURL = process.env.NEXO_E2E_BASE_URL;
if (!process.env.NEXO_E2E_RUN || !baseURL || !/^http:\/\/127\.0\.0\.1:\d+$/.test(baseURL)) {
  throw new Error('Execute scripts/e2e.ps1 para usar exclusivamente o ambiente descartável.');
}
const output = process.env.NEXO_E2E_OUTPUT!;
export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 60000,
  expect: { timeout: 10000 },
  outputDir: path.join(output, 'results'),
  reporter: [['list'], ['html', { outputFolder: path.join(output, 'report'), open: 'never' }]],
  use: {
    baseURL,
    browserName: 'chromium',
    channel: process.env.NEXO_E2E_BROWSER === 'msedge' ? 'msedge' : undefined,
    headless: true,
    actionTimeout: 15000,
    locale: 'pt-BR',
    timezoneId: 'America/Sao_Paulo',
    viewport: { width: 1440, height: 1000 },
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'off',
  },
});
