import { defineConfig, devices } from 'playwright/test';

const PORT = 4173;
const { defaultBrowserType: _ignored, ...iphone } = devices['iPhone 14']!;

/**
 * Browser tests run against the production build. The "phone" project is
 * Chromium at iPhone size, which is not the same as Safari. Set E2E_WEBKIT=1
 * (CI does) to also run Safari's engine. Neither replaces a real iPhone.
 */
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 60_000,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list']],
  use: { baseURL: `http://localhost:${PORT}`, trace: 'retain-on-failure', screenshot: 'only-on-failure' },
  webServer: {
    command: 'node dist/server/index.js',
    url: `http://localhost:${PORT}/healthz`,
    env: { PORT: String(PORT), FORCE_ROUND_SECONDS: '9', RELAX_LIMITS_FOR_TESTS: '1' },
    reuseExistingServer: false,
  },
  projects: [
    { name: 'phone', use: { ...iphone, browserName: 'chromium' } },
    { name: 'desktop', use: { browserName: 'chromium', viewport: { width: 1280, height: 720 } } },
    ...(process.env.E2E_WEBKIT ? [{ name: 'phone-webkit', use: { ...iphone, browserName: 'webkit' as const } }] : []),
  ],
});
