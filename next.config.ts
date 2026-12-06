import type { NextConfig } from 'next';

/**
 * Static security headers sent on every response.
 *
 * `Content-Security-Policy` is emitted per-request in `proxy.ts` with a fresh
 * cryptographic script nonce (`'nonce-...' 'strict-dynamic'`), removing
 * `'unsafe-inline'` from production `script-src` (SEC-2026-019).
 */
const securityHeaders = [
  {
    key: 'Strict-Transport-Security',
    value: 'max-age=63072000; includeSubDomains; preload',
  },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=(), payment=()',
  },
];

/** Next.js configuration for the frontend application. */
const nextConfig: NextConfig = {
  // Emits standalone build artifacts into the configured dist directory so
  // isolated Playwright runs (.next-e2e) never contend with a running next dev.
  distDir: process.env.NEXT_DIST_DIR || '.next',
  output: 'standalone',
  // Version disclosure buys an attacker a CVE list and buys us nothing.
  poweredByHeader: false,
  images: {
    // Only these packaged PNGs are rendered through next/image.
    localPatterns: [
      { pathname: '/logo.png', search: '' },
      { pathname: '/topics/*.png', search: '' },
    ],
    remotePatterns: [],
    formats: ['image/webp'],
    dangerouslyAllowSVG: false,
  },
  experimental: {
    // Required for forbidden() / unauthorized() and their file conventions,
    // which the DAL uses to reject cross-role access.
    authInterrupts: true,
  },
  async headers() {
    return [
      { source: '/:path*', headers: securityHeaders },
      // Anything under /public is served `max-age=0` by default, so the type
      // would be re-validated on every navigation. Each font filename carries
      // its upstream revision (`-v16-`, `-v21-`), so a new cut arrives under a
      // new URL and pinning the old one costs nothing.
      {
        source: '/fonts/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
    ];
  },
};

export default nextConfig;
/**
 * @file next.config.ts
 * @description Enables Next.js features required by the application's authorization boundaries and sets response security headers.
 */
