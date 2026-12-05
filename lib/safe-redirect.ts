/**
 * @file safe-redirect.ts
 * @description Constrains caller-supplied redirect targets to paths inside this application.
 */

const SENTINEL_ORIGIN = 'https://shahrzad.internal';

/** Rejects ASCII control characters (C0/DEL, stripped by WHATWG URL parsing) and backslashes. */
function hasUnsafeRedirectChars(value: string): boolean {
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f || code === 0x5c) return true;
  }
  return false;
}

/**
 * Returns a canonical same-origin path when `value` stays within this app, and
 * `undefined` otherwise (SEC-2026-006).
 *
 * `?next=` arrives on an unauthenticated route from anywhere — a link in an
 * email, a search result, an attacker's page. Prefix heuristics alone miss
 * WHATWG URL parsing differentials where `\t`, `\r`, and `\n` are stripped
 * before authority parsing (turning `/\t/evil.example` into `//evil.example`),
 * as well as `///evil.example` or `/.//evil.example`. Parsing against a fixed
 * sentinel origin guarantees the returned target can never leave this origin.
 */
export function safeNextPath(value: unknown): string | undefined {
  if (typeof value !== 'string' || !value.startsWith('/')) return undefined;
  if (hasUnsafeRedirectChars(value) || value.startsWith('//')) {
    return undefined;
  }

  try {
    const parsed = new URL(value, SENTINEL_ORIGIN);
    if (
      parsed.origin !== SENTINEL_ORIGIN ||
      !parsed.pathname.startsWith('/') ||
      parsed.pathname.startsWith('//')
    ) {
      return undefined;
    }
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return undefined;
  }
}
