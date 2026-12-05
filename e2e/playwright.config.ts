import { defineConfig, devices } from '@playwright/test';
import { E2E, ROOT } from './env';

export default defineConfig({
  testDir: './tests',
  globalSetup: './global-setup.ts',
  fullyParallel: true,
  forbidOnly: !!process.env['CI'],
  retries: process.env['CI'] ? 2 : 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: E2E.webUrl,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'setup', testMatch: /.*\.setup\.ts/ },
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'], storageState: E2E.storageState },
      dependencies: ['setup'],
    },
  ],
  // Started in order, each awaited, before globalSetup. Own ports and the e2e
  // database; never reuse a dev server, which would point at the dev database.
  webServer: [
    {
      // Shared is built here, once, before either app needs its dist/.
      command: 'pnpm build:shared && pnpm --filter @sync-notes/api exec nest start',
      cwd: ROOT,
      url: E2E.apiUrl,
      reuseExistingServer: false,
      timeout: 180_000,
      env: {
        DATABASE_URL: E2E.databaseUrl,
        PORT: '3100',
        FRONTEND_URL: E2E.webUrl,
        // Tests never sign up; this makes any accidental send fail instead of mailing.
        MAILGUN_API_KEY: 'e2e-mail-disabled',
      },
    },
    {
      // A production build served by `vite preview`, built into e2e/ so dist/ is untouched.
      command:
        'pnpm --filter @sync-notes/web exec vite build --outDir ../../e2e/.web-dist --emptyOutDir' +
        ' && pnpm --filter @sync-notes/web exec vite preview --outDir ../../e2e/.web-dist --port 5174 --strictPort',
      cwd: ROOT,
      url: E2E.webUrl,
      reuseExistingServer: false,
      timeout: 180_000,
      // No trailing slash: the app appends paths like `/auth/signin`.
      env: { VITE_BASE_URL: E2E.apiUrl },
    },
  ],
});
