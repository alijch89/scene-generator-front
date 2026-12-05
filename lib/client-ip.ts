/**
 * @file client-ip.ts
 * @description Extracts and validates the end-user IP from reverse-proxy headers for internal API forwarding.
 */

const IPV4_SEGMENT = /^(?:0|[1-9]\d{0,2})$/;

/** Strict IPv4 literal check without Node-only imports so it is safe across runtimes. */
function isValidIpv4(value: string): boolean {
  const parts = value.split('.');
  if (parts.length !== 4) return false;
  return parts.every((part) => {
    if (!IPV4_SEGMENT.test(part)) return false;
    const n = Number(part);
    return n >= 0 && n <= 255;
  });
}

const IPV6_GROUP = /^[0-9a-fA-F]{1,4}$/;

/** Strict RFC 4291 IPv6 literal check (including IPv4-mapped addresses like `::ffff:1.2.3.4`). */
function isValidIpv6(value: string): boolean {
  if (value.length < 2 || value.length > 45 || !value.includes(':')) {
    return false;
  }
  const halves = value.split('::');
  if (halves.length > 2) return false;

  const parseGroups = (segment: string, allowIpv4Tail: boolean): number | null => {
    if (!segment) return 0;
    const parts = segment.split(':');
    let count = 0;
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i] ?? '';
      if (allowIpv4Tail && i === parts.length - 1 && part.includes('.')) {
        if (!isValidIpv4(part)) return null;
        count += 2;
      } else if (IPV6_GROUP.test(part)) {
        count += 1;
      } else {
        return null;
      }
    }
    return count;
  };

  if (halves.length === 1) {
    const groups = parseGroups(halves[0] ?? '', true);
    return groups === 8;
  }

  const left = parseGroups(halves[0] ?? '', false);
  const right = parseGroups(halves[1] ?? '', true);
  if (left === null || right === null) return false;
  return left + right < 8;
}

/** Whether `value` is a syntactically valid IPv4 or IPv6 address literal. */
export function isValidIpLiteral(value: string): boolean {
  return isValidIpv4(value) || isValidIpv6(value);
}

/**
 * Extracts the end-user IP set by the trusted edge proxy (Nginx).
 *
 * Prefers `x-real-ip` (`proxy_set_header X-Real-IP $remote_addr;`, which a
 * browser cannot spoof through Nginx). When absent, takes the rightmost entry
 * of `x-forwarded-for`, matching Express's `trust proxy = 1` behavior against
 * client-prepended `X-Forwarded-For` headers.
 */
export function extractClientIp(
  headerStore: Pick<Headers, 'get'>,
): string | undefined {
  const realIp = headerStore.get('x-real-ip')?.trim();
  if (realIp && isValidIpLiteral(realIp)) return realIp;

  const forwarded = headerStore.get('x-forwarded-for');
  if (!forwarded) return undefined;

  const entries = forwarded
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);
  const rightmost = entries.at(-1);
  return rightmost && isValidIpLiteral(rightmost) ? rightmost : undefined;
}
