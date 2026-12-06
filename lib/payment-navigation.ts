/**
 * @file payment-navigation.ts
 * @description Validates and performs browser handoff to an external payment gateway URL.
 */

import { safePayUrl } from './safe-redirect';

/** User-facing Persian error shown when the API returns an invalid payment gateway URL. */
export const INVALID_PAY_URL_MESSAGE = 'نشانی درگاه پرداخت معتبر نیست.';

/** Isolates top-level browser navigation so tests can spy on redirects without mutating jsdom's Location. */
export const browserNavigation = {
  assign(url: string) {
    window.location.assign(url);
  },
};

/**
 * Validates `rawUrl` against allowed payment-gateway schemes before navigating
 * the browser (SEC-2026-016).
 *
 * @returns `true` when navigation started, or `false` when `rawUrl` was rejected.
 */
export function navigateToPayUrl(rawUrl: unknown): boolean {
  const safeUrl = safePayUrl(rawUrl);
  if (!safeUrl) return false;
  browserNavigation.assign(safeUrl);
  return true;
}
