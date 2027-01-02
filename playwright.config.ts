import { defineConfig, devices } from '@playwright/test'

// The login reads the first admin from .env, as the server does.
import 'dotenv/config'

// A site that is online already is only looked at: SITE=https://krateron.com pnpm test:e2e
const { CI, PORT = '3000', SITE } = process.env
const baseURL = SITE ?? `http://localhost:${PORT}`

export default defineConfig({
  testDir: './tests/e2e',
  // These write pages and answers, which needs a database of its own.
  testIgnore: SITE ? /(admin|blocks|survey)\.e2e/ : undefined,
  globalSetup: SITE ? undefined : './tests/e2e/content.ts',
  forbidOnly: !!CI,
  fullyParallel: true,
  retries: CI ? 1 : 0,
  workers: 3,
  reporter: 'list',
  // A write makes every page anew, so the first visit to each waits for the database.
  timeout: 60_000,
  expect: { timeout: 15_000 },
  use: {
    ...devices['Desktop Chrome'],
    channel: 'chromium',
    baseURL,
    trace: 'on-first-retry',
  },
  // The production build, with what `pnpm fill` wrote before it.
  webServer: SITE
    ? undefined
    : { command: 'pnpm start', env: { PORT }, reuseExistingServer: !CI, url: `${baseURL}/en/` },
})
