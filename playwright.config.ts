import { defineConfig } from '@playwright/test';

const web = process.env.E2E_WEB_PORT ??= '5185';
process.env.E2E_API_PORT ??= '5055';
process.env.E2E_EMAIL ??= 'e2e-admin@example.test';
// A throwaway account in a throwaway database that exists only while the tests run.
process.env.E2E_PASSWORD ??= 'e2e-throwaway-password';

// BROWSER_CHANNEL=msedge or chrome uses an installed browser instead of Playwright's own.
const channel = process.env.BROWSER_CHANNEL;
export default defineConfig({
  testDir: 'e2e',
  workers: 1,
  timeout: 45_000,
  expect: { timeout: 10_000 },
  reporter: 'list',
  use: { baseURL: `http://localhost:${web}`, channel, trace: 'retain-on-failure', navigationTimeout: 30_000 },
  webServer: { command: 'node e2e/serve.mjs', url: `http://localhost:${web}/api/health`, timeout: 90_000, gracefulShutdown: { signal: 'SIGTERM', timeout: 5000 } },
});
