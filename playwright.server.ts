import { existsSync } from 'node:fs';
import { defineConfig, devices, type PlaywrightTestConfig } from '@playwright/test';
import { E2E_BASE_URL, E2E_PORT } from './playwright.env';

export { AUTH_E2E_ENV, E2E_BASE_URL, E2E_DIST_DIR, E2E_PORT, PUBLIC_E2E_ENV } from './playwright.env';

const useExternalServer = Boolean(process.env.FRONTEND_E2E_BASE_URL);
const systemChromium =
  process.env.PLAYWRIGHT_CHROMIUM_PATH ?? '/usr/bin/google-chrome';

/**
 * Shared Playwright configuration builder used by both public and
 * authenticated browser configs.
 */
export function buildPlaywrightConfig(options: {
  serverEnv: Record<string, string>;
  testMatch: string;
  testIgnore?: string;
  workers?: number;
}): PlaywrightTestConfig {
  return defineConfig({
    testDir: './',
    testMatch: options.testMatch,
    ...(options.testIgnore ? { testIgnore: options.testIgnore } : {}),
    fullyParallel: options.workers === undefined,
    forbidOnly: Boolean(process.env.CI),
    retries: process.env.CI ? 1 : 0,
    workers: options.workers ?? (process.env.CI ? 1 : undefined),
    reporter: process.env.CI ? [['html', { open: 'never' }], ['line']] : 'list',
    use: {
      baseURL: E2E_BASE_URL,
      // Pinned to light so OS dark-mode defaults never silently change layout/palette assertions;
      // matches root layout's fallback `data-theme='light'`.
      colorScheme: 'light',
      launchOptions: existsSync(systemChromium)
        ? { executablePath: systemChromium }
        : undefined,
      trace: 'retain-on-failure',
      screenshot: 'only-on-failure',
    },
    projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
    ...(useExternalServer
      ? {}
      : {
          webServer: {
            command: 'node playwright.serve.mjs',
            url: E2E_BASE_URL,
            // Never reuse an existing server that might be running stale code or wrong env.
            reuseExistingServer: false,
            timeout: 180_000,
            env: {
              ...options.serverEnv,
              E2E_PORT,
            },
          },
        }),
  });
}
