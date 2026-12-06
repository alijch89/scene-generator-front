/**
 * @file safe-redirect.ts
 * @description Constrains in-app redirects to same-origin paths and external payment handoffs to validated HTTP(S) URLs.
 */

const SENTINEL_ORIGIN = 'https://shahrzad.internal';
const LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);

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

/**
 * Validates an external payment-gateway URL returned by the API (SEC-2026-016).
 *
 * Requires an absolute `https:` URL (or `http:` only in non-production
 * environments or for loopback test gateways). Rejects dangerous schemes such
 * as `javascript:` or `data:`, relative / protocol-relative targets, embedded
 * credentials, surrounding whitespace, backslashes, and ASCII control chars.
 */
export function safePayUrl(
  value: unknown,
  options?: { allowHttp?: boolean },
): string | undefined {
  if (
    typeof value !== 'string' ||
    value.length === 0 ||
    value !== value.trim()
  ) {
    return undefined;
  }
  if (hasUnsafeRedirectChars(value)) return undefined;

  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    return undefined;
  }

  if (!parsed.hostname || parsed.username || parsed.password) {
    return undefined;
  }

  if (parsed.protocol === 'https:') {
    return parsed.toString();
  }

  if (parsed.protocol === 'http:') {
    const allowHttp =
      options?.allowHttp ??
      (process.env.NODE_ENV !== 'production' ||
        LOOPBACK_HOSTS.has(parsed.hostname.toLowerCase()));
    return allowHttp ? parsed.toString() : undefined;
  }

  return undefined;
}
