/**
 * Isolated E2E port and Next build directory so Playwright runs never collide
 * with a developer's active `next dev` session on port 3000 / `.next`.
 */
export const E2E_PORT = process.env.E2E_PORT ?? '3101';
export const E2E_DIST_DIR = '.next-e2e';
export const E2E_BASE_URL =
  process.env.FRONTEND_E2E_BASE_URL ?? `http://127.0.0.1:${E2E_PORT}`;

const e2eApiUrl = process.env.E2E_API_URL ?? 'http://127.0.0.1:3001/api/v1';

/**
 * Every optional env var read by app/lib/next.config is pinned explicitly so
 * local `.env*` files never decide what a suite asserts.
 */
export const PUBLIC_E2E_ENV = {
  // Forces isolated distDir so Playwright never touches `.next/`.
  NEXT_DIST_DIR: E2E_DIST_DIR,
  // Public suite has no backend dependency; point to an unreachable stub origin.
  NEXT_PUBLIC_API_URL: 'http://127.0.0.1:3999/api/v1',
  // Empty string disables internal Docker override in lib/api.ts.
  INTERNAL_API_URL: '',
  // Empty string suppresses absolute production social-card URLs.
  NEXT_PUBLIC_SITE_URL: '',
  // Empty string ensures public runs never send a shared internal-bypass token.
  INTERNAL_API_TOKEN: '',
} as const;

export const AUTH_E2E_ENV = {
  // Forces isolated distDir so Playwright never touches `.next/`.
  NEXT_DIST_DIR: E2E_DIST_DIR,
  // Points browser requests at the real test Nest API.
  NEXT_PUBLIC_API_URL: e2eApiUrl,
  // Points SSR/DAL requests at the same test Nest API.
  INTERNAL_API_URL: e2eApiUrl,
  // Matches the ephemeral E2E server origin for server-action origin proof.
  NEXT_PUBLIC_SITE_URL: E2E_BASE_URL,
  // Passes the test stack's internal caller token when provided, else empty.
  INTERNAL_API_TOKEN: process.env.E2E_INTERNAL_API_TOKEN ?? '',
} as const;
