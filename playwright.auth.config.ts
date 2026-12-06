import { AUTH_E2E_ENV, buildPlaywrightConfig } from './playwright.server';

/**
 * Authenticated browser suite: exercises real sign-up, sign-in, and mutations
 * against the real Nest API + test database. Runs serially to avoid rate-limit
 * and shared-account fixture collisions.
 */
export default buildPlaywrightConfig({
  serverEnv: AUTH_E2E_ENV,
  testMatch: '**/*.auth.e2e.spec.ts',
  workers: 1,
});
