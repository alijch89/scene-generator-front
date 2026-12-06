/**
 * @file csp.ts
 * @description Builds per-request nonce-based Content Security Policy headers (SEC-2026-019).
 */

/** Request header forwarded from `proxy.ts` to `RootLayout` carrying the per-request script nonce. */
export const CSP_NONCE_HEADER = 'x-nonce';

/** Resolves the browser-facing API origin permitted in connect/img/media CSP directives. */
export function resolveApiOrigin(
  rawApiUrl: string | undefined = process.env.NEXT_PUBLIC_API_URL,
): string {
  try {
    return new URL(rawApiUrl ?? 'http://localhost:3001/api').origin;
  } catch {
    return 'http://localhost:3001';
  }
}

/** Generates a 128-bit cryptographically random base64 nonce for one HTTP response. */
export function generateCspNonce(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Buffer.from(bytes).toString('base64');
}

/**
 * Builds the serialized `Content-Security-Policy` header for one request.
 *
 * Production omits `'unsafe-inline'` and `'unsafe-eval'` from `script-src`,
 * relying on the per-request nonce and `'strict-dynamic'` (SEC-2026-019).
 * Development retains `'unsafe-eval'` for React dev stack reconstruction and HMR.
 */
export function buildCspHeader(
  nonce: string,
  options?: { isProd?: boolean; apiOrigin?: string },
): string {
  const isProd = options?.isProd ?? process.env.NODE_ENV === 'production';
  const apiOrigin = options?.apiOrigin ?? resolveApiOrigin();

  const scriptSrc = [
    "'self'",
    `'nonce-${nonce}'`,
    "'strict-dynamic'",
    ...(isProd ? [] : ["'unsafe-eval'"]),
  ].join(' ');

  return [
    "default-src 'self'",
    `connect-src 'self' ${apiOrigin}`,
    // The eNAMAD trust seal loads from eNAMAD's own host (components/public/enamad-seal.tsx).
    `img-src 'self' data: blob: ${apiOrigin} https://trustseal.enamad.ir`,
    `media-src 'self' blob: ${apiOrigin}`,
    // Both font families are vendored under public/fonts.
    "font-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    `script-src ${scriptSrc}`,
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'",
  ].join('; ');
}
