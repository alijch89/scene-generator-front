import { extractClientIp, isValidIpLiteral } from './client-ip';

const headersOf = (values: Record<string, string | undefined>) => ({
  get: (name: string) => values[name.toLowerCase()] ?? null,
});

describe('extractClientIp (SEC-2026-005)', () => {
  it('prefers x-real-ip over x-forwarded-for', () => {
    expect(
      extractClientIp(
        headersOf({
          'x-real-ip': '203.0.113.10',
          'x-forwarded-for': '198.51.100.1, 203.0.113.10',
        }),
      ),
    ).toBe('203.0.113.10');
  });

  it('uses the rightmost x-forwarded-for hop when x-real-ip is absent', () => {
    expect(
      extractClientIp(
        headersOf({
          'x-forwarded-for': '198.51.100.99, 203.0.113.55',
        }),
      ),
    ).toBe('203.0.113.55');
  });

  it('accepts IPv6 and IPv4-mapped IPv6 addresses', () => {
    expect(
      extractClientIp(headersOf({ 'x-real-ip': '2001:db8::1' })),
    ).toBe('2001:db8::1');
    expect(
      extractClientIp(headersOf({ 'x-real-ip': '::ffff:203.0.113.5' })),
    ).toBe('::ffff:203.0.113.5');
  });

  it.each([
    'not-an-ip',
    '999.0.0.1',
    '203.0.113.10:8080',
    '203.0.113.10\r\nX-Injected: 1',
    '01.2.3.4',
    '',
  ])('rejects malformed IP candidate %j', (candidate) => {
    expect(isValidIpLiteral(candidate)).toBe(false);
    expect(
      extractClientIp(headersOf({ 'x-real-ip': candidate })),
    ).toBeUndefined();
  });
});
