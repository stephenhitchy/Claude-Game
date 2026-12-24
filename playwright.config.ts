import { defineConfig, devices } from 'playwright/test';

const PORT = 4173;
const { defaultBrowserType: _ignored, ...iphone } = devices['iPhone 14']!;

/**
 * Browser tests run against the production build. A desktop browser is the
 * platform this game targets, so `desktop` always runs.
 *
 *   E2E_BROWSERS=firefox,edge   also run those (CI does)
 *   E2E_MOBILE=1                also run the phone layouts, as a regression check
 *   E2E_WEBKIT=1                with E2E_MOBILE, also in Safari's engine
 *
 * None of these replaces a person playing on a real machine.
 */
const extra = (process.env.E2E_BROWSERS ?? '').split(',');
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
    env: { PORT: String(PORT), FORCE_ROUND_SECONDS: '13', RELAX_LIMITS_FOR_TESTS: '1' },
    reuseExistingServer: false,
  },
  projects: [
    { name: 'desktop', use: { browserName: 'chromium', viewport: { width: 1366, height: 768 } } },
    ...(extra.includes('firefox') ? [{ name: 'desktop-firefox', use: { browserName: 'firefox' as const, viewport: { width: 1366, height: 768 } } }] : []),
    ...(extra.includes('edge') ? [{ name: 'desktop-edge', use: { channel: 'msedge', viewport: { width: 1366, height: 768 } } }] : []),
    ...(process.env.E2E_MOBILE ? [{ name: 'phone', use: { ...iphone, browserName: 'chromium' as const } }] : []),
    ...(process.env.E2E_MOBILE && process.env.E2E_WEBKIT ? [{ name: 'phone-webkit', use: { ...iphone, browserName: 'webkit' as const } }] : []),
  ],
});
