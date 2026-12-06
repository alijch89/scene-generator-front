import { buildPlaywrightConfig, PUBLIC_E2E_ENV } from './playwright.server';

/** Public browser suite: runs without a backend API or test user accounts. */
export default buildPlaywrightConfig({
  serverEnv: PUBLIC_E2E_ENV,
  testMatch: '**/*.e2e.spec.ts',
  testIgnore: '**/*.auth.e2e.spec.ts',
});
