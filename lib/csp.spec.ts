import {
  buildCspHeader,
  generateCspNonce,
  resolveApiOrigin,
} from './csp';

describe('nonce-based CSP builder (SEC-2026-019)', () => {
  it('generates distinct 128-bit base64 nonces', () => {
    const a = generateCspNonce();
    const b = generateCspNonce();
    expect(a).not.toBe(b);
    expect(Buffer.from(a, 'base64').byteLength).toBe(16);
    expect(Buffer.from(b, 'base64').byteLength).toBe(16);
  });

  it('builds strict script-src with nonce and strict-dynamic and without unsafe-inline/unsafe-eval in production', () => {
    const header = buildCspHeader('test-nonce-123', {
      isProd: true,
      apiOrigin: 'https://api.shahrzad.test',
    });
    const directives = Object.fromEntries(
      header.split(';').map((entry) => {
        const trimmed = entry.trim();
        const space = trimmed.indexOf(' ');
        return [trimmed.slice(0, space), trimmed.slice(space + 1)];
      }),
    );

    expect(directives['default-src']).toBe("'self'");
    expect(directives['script-src']).toBe(
      "'self' 'nonce-test-nonce-123' 'strict-dynamic'",
    );
    expect(directives['script-src']).not.toContain('unsafe-inline');
    expect(directives['script-src']).not.toContain('unsafe-eval');
    expect(directives['connect-src']).toBe("'self' https://api.shahrzad.test");
    expect(directives['img-src']).toContain('https://trustseal.enamad.ir');
    expect(directives['frame-ancestors']).toBe("'none'");
    expect(directives['object-src']).toBe("'none'");
    expect(directives['form-action']).toBe("'self'");
  });

  it('keeps unsafe-eval only in non-production while still omitting unsafe-inline from script-src', () => {
    const header = buildCspHeader('dev-nonce', { isProd: false });
    const scriptSrc = header
      .split(';')
      .map((entry) => entry.trim())
      .find((entry) => entry.startsWith('script-src '));

    expect(scriptSrc).toBe(
      "script-src 'self' 'nonce-dev-nonce' 'strict-dynamic' 'unsafe-eval'",
    );
    expect(scriptSrc).not.toContain('unsafe-inline');
  });

  it('falls back safely when NEXT_PUBLIC_API_URL is malformed', () => {
    expect(resolveApiOrigin('not-a-valid-url')).toBe('http://localhost:3001');
    expect(resolveApiOrigin('https://api.shahrzad.test/api/v1')).toBe(
      'https://api.shahrzad.test',
    );
  });
});
