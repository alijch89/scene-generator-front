import type { NextConfig } from 'next';

/**
 * Origin the browser loads media and JSON from. Part of the CSP because the
 * API is a different origin in every deployment of this stack.
 */
const apiOrigin = (() => {
  try {
    return new URL(
      process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001/api',
    ).origin;
  } catch {
    return 'http://localhost:3001';
  }
})();

/**
 * `eval()` is a development-only dependency: React's dev build uses it to
 * reconstruct callstacks from other environments, and the dev server's bundles
 * are eval-wrapped for HMR. Both are absent from a production build, so the
 * relaxation never reaches a deployed response.
 */
const scriptSrc = [
  "'self'",
  "'unsafe-inline'",
  ...(process.env.NODE_ENV === 'production' ? [] : ["'unsafe-eval'"]),
].join(' ');

/**
 * Sent on every response.
 *
 * Neither tier set any of these before, which left the payment and
 * account-deletion flows framable, the media endpoints MIME-sniffable, and a
 * first visit over HTTP downgradeable.
 *
 * `unsafe-inline` for styles is Next's requirement for its own injected
 * critical CSS; scripts get `unsafe-inline` only because the anti-FOUC script
 * in `app/layout.tsx` carries no nonce yet, and `unsafe-eval` is dropped from
 * production builds — nothing in the shipped bundle needs it.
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
  {
    key: 'Content-Security-Policy',
    value: [
      "default-src 'self'",
      `connect-src 'self' ${apiOrigin}`,
      // The eNAMAD trust seal has to load from eNAMAD's own host (see
      // components/public/enamad-seal.tsx); it is the one image not vendored.
      `img-src 'self' data: blob: ${apiOrigin} https://trustseal.enamad.ir`,
      `media-src 'self' blob: ${apiOrigin}`,
      // Both families are served out of public/fonts now; no third-party
      // origin has to be allowed for type any more.
      "font-src 'self'",
      "style-src 'self' 'unsafe-inline'",
      `script-src ${scriptSrc}`,
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "object-src 'none'",
    ].join('; '),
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
