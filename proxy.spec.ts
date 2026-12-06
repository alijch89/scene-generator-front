import { CSP_NONCE_HEADER } from '@/lib/csp';
import { proxy } from './proxy';

const mockDeleteCookie = jest.fn();
const mockNextCalls: { requestHeaders?: Headers }[] = [];

jest.mock('next/server', () => ({
  NextResponse: {
    redirect: (url: URL) => {
      const headers = new Headers({ location: url.toString() });
      return {
        status: 307,
        headers,
      };
    },
    next: (init?: { request?: { headers?: Headers } }) => {
      mockNextCalls.push({ requestHeaders: init?.request?.headers });
      return {
        status: 200,
        headers: new Headers(),
        cookies: { delete: mockDeleteCookie },
      };
    },
  },
}));

const requestFor = (
  path: string,
  cookies: Record<string, string> = {},
  headers: Record<string, string> = {},
  origin = 'http://localhost',
) => {
  const nextUrl = new URL(`${origin}${path}`) as URL & {
    clone: () => URL;
  };
  nextUrl.clone = () => {
    const clone = new URL(nextUrl.toString()) as URL & { clone: () => URL };
    clone.clone = () => new URL(clone.toString());
    return clone;
  };
  return {
    nextUrl,
    headers: new Headers(headers),
    cookies: {
      get: (name: string) =>
        cookies[name] ? { value: cookies[name] } : undefined,
    },
  } as unknown as Parameters<typeof proxy>[0];
};

describe('route proxy', () => {
  beforeEach(() => {
    mockDeleteCookie.mockClear();
    mockNextCalls.length = 0;
  });

  it('redirects an anonymous visitor from protected parent routes to login', () => {
    const response = proxy(requestFor('/library'));
    expect(response.headers.get('location')).toBe(
      'http://localhost/login?reason=expired&next=%2Flibrary',
    );
  });

  it('keeps a forged parent role hint out of the admin area', () => {
    const response = proxy(
      requestFor('/admin', { sid: 'session', role: 'User' }),
    );
    expect(response.headers.get('location')).toBe('http://localhost/dashboard');
  });

  it('redirects an authenticated parent away from auth pages', () => {
    const response = proxy(
      requestFor('/login', { sid: 'session', role: 'User' }),
    );
    expect(response.headers.get('location')).toBe('http://localhost/dashboard');
  });

  it('allows public routes through without cookies', () => {
    expect(proxy(requestFor('/features')).status).toBe(200);
  });

  it('sends an anonymous visitor away from the forced password change', () => {
    const response = proxy(requestFor('/change-password'));
    expect(response.headers.get('location')).toBe(
      'http://localhost/login?reason=expired&next=%2Fchange-password',
    );
  });

  it.each([['User'], ['Admin']])(
    'lets a signed-in %s reach the forced password change',
    (role) => {
      // Neither half of the product owns this route: whether the change is
      // actually owed is decided by the page, which can read the account.
      expect(
        proxy(requestFor('/change-password', { sid: 'session', role })).status,
      ).toBe(200);
    },
  );
  describe('the expired-login URL', () => {
    const signedIn = { sid: 'session', role: 'User' };

    it('sends a signed-in visitor on to where an earlier anonymous redirect was heading', () => {
      // Next.js prefetches the public header's «ساخت قصه» link while logged
      // out, the browser keeps the redirect, and replays it after login.
      const response = proxy(
        requestFor('/login?reason=expired&next=%2Fwizard', signedIn),
      );
      expect(response.headers.get('location')).toBe('http://localhost/wizard');
    });

    it('never logs a visitor out when that replay is only a prefetch', () => {
      // The incident: the replayed prefetch carried the fresh session cookie
      // and the proxy deleted it two seconds after every login.
      const response = proxy(
        requestFor(
          '/login?reason=expired&next=%2Fwizard&_rsc=IOe_mmh6jQxP6_Ru',
          signedIn,
          { rsc: '1', 'next-router-prefetch': '1' },
        ),
      );
      expect(response.headers.get('location')).toBe('http://localhost/wizard');
      expect(mockDeleteCookie).not.toHaveBeenCalled();
    });

    it('does not follow a next that points back at the auth pages', () => {
      const response = proxy(
        requestFor('/login?reason=expired&next=%2Flogin', signedIn),
      );
      expect(response.headers.get('location')).toBe(
        'http://localhost/dashboard',
      );
    });

    it.each([
      '%2F%2Fevil.example',
      '%2F%09%2Fevil.example%2Fphish',
      '%2F%0a%2Fevil.example%2Fphish',
      '%2F%0d%2Fevil.example%2Fphish',
      '%2F%2F%2Fevil.example',
    ])('ignores a next that leaves the app (%s)', (encodedNext) => {
      const response = proxy(
        requestFor(`/login?reason=expired&next=${encodedNext}`, signedIn),
      );
      expect(response.status).toBe(200);
      expect(response.headers.get('location')).toBeNull();
    });

    it('clears a stale session cookie only on same-origin document loads (SEC-2026-017)', () => {
      // lib/dal.ts redirects here without `next` after the API said 401.
      const response = proxy(
        requestFor('/login?reason=expired', signedIn, {
          'sec-fetch-site': 'same-origin',
        }),
      );
      expect(response.status).toBe(200);
      expect(mockDeleteCookie).toHaveBeenCalledWith({
        name: 'sid',
        path: '/',
        httpOnly: true,
        sameSite: 'lax',
        secure: false,
      });
      expect(mockDeleteCookie).toHaveBeenCalledWith({
        name: 'role',
        path: '/',
        httpOnly: false,
        sameSite: 'lax',
        secure: false,
      });
    });

    it('sets Secure when clearing stale cookies over HTTPS (SEC-2026-017)', () => {
      const response = proxy(
        requestFor('/login?reason=expired', signedIn, {
          'sec-fetch-site': 'same-origin',
          'x-forwarded-proto': 'https',
        }),
      );
      expect(response.status).toBe(200);
      expect(mockDeleteCookie).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'sid', secure: true, httpOnly: true }),
      );
      expect(mockDeleteCookie).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'role',
          secure: true,
          httpOnly: false,
        }),
      );
    });

    it.each([
      ['cross-site navigation', { 'sec-fetch-site': 'cross-site' }],
      ['same-site subdomain navigation', { 'sec-fetch-site': 'same-site' }],
      ['direct/unknown Sec-Fetch-Site none', { 'sec-fetch-site': 'none' }],
      ['missing Sec-Fetch-Site header', {}],
    ])(
      'refuses to delete cookies on %s to prevent cross-site logout DoS (SEC-2026-017)',
      (_label, headers) => {
        const response = proxy(
          requestFor('/login?reason=expired', signedIn, headers),
        );
        expect(response.status).toBe(200);
        expect(mockDeleteCookie).not.toHaveBeenCalled();
      },
    );

    it.each([
      ['an RSC fetch', { 'sec-fetch-site': 'same-origin', rsc: '1' }],
      [
        'a prefetch',
        { 'sec-fetch-site': 'same-origin', 'next-router-prefetch': '1' },
      ],
      [
        'a segment prefetch',
        {
          'sec-fetch-site': 'same-origin',
          'next-router-segment-prefetch': '/login',
        },
      ],
    ])('leaves the cookie alone on %s', (_name, headers) => {
      const response = proxy(
        requestFor('/login?reason=expired', signedIn, headers),
      );
      expect(response.status).toBe(200);
      expect(mockDeleteCookie).not.toHaveBeenCalled();
    });
  });

  describe('nonce-based Content-Security-Policy (SEC-2026-019)', () => {
    const originalNodeEnv = process.env.NODE_ENV;

    afterEach(() => {
      Object.defineProperty(process.env, 'NODE_ENV', {
        value: originalNodeEnv,
        configurable: true,
        writable: true,
      });
    });

    it('emits a unique per-request nonce in script-src without unsafe-inline or unsafe-eval in production', () => {
      Object.defineProperty(process.env, 'NODE_ENV', {
        value: 'production',
        configurable: true,
        writable: true,
      });

      const first = proxy(requestFor('/features'));
      const firstForwarded = mockNextCalls.at(-1)?.requestHeaders;
      const second = proxy(requestFor('/features'));
      const secondForwarded = mockNextCalls.at(-1)?.requestHeaders;

      const csp1 = first.headers.get('Content-Security-Policy');
      const csp2 = second.headers.get('Content-Security-Policy');
      const nonce1 = firstForwarded?.get(CSP_NONCE_HEADER);
      const nonce2 = secondForwarded?.get(CSP_NONCE_HEADER);

      expect(csp1).toBeTruthy();
      expect(csp2).toBeTruthy();
      expect(nonce1).toBeTruthy();
      expect(nonce2).toBeTruthy();
      expect(nonce1).not.toBe(nonce2);

      const scriptSrc1 = csp1
        ?.split(';')
        .map((part) => part.trim())
        .find((part) => part.startsWith('script-src '));
      expect(scriptSrc1).toBe(
        `script-src 'self' 'nonce-${nonce1}' 'strict-dynamic'`,
      );
      expect(scriptSrc1).not.toContain('unsafe-inline');
      expect(scriptSrc1).not.toContain('unsafe-eval');

      // Forwarded request CSP matches response CSP so Next.js injects the same nonce.
      expect(firstForwarded?.get('Content-Security-Policy')).toBe(csp1);
      expect(secondForwarded?.get('Content-Security-Policy')).toBe(csp2);
    });

    it('overwrites any attacker-supplied incoming x-nonce header', () => {
      proxy(requestFor('/features', {}, { [CSP_NONCE_HEADER]: 'spoofed' }));
      const forwarded = mockNextCalls.at(-1)?.requestHeaders;
      expect(forwarded?.get(CSP_NONCE_HEADER)).not.toBe('spoofed');
      expect(forwarded?.get('Content-Security-Policy')).toContain(
        `'nonce-${forwarded?.get(CSP_NONCE_HEADER)}'`,
      );
    });

    it('also attaches Content-Security-Policy on proxy redirect responses', () => {
      const response = proxy(requestFor('/library'));
      expect(response.status).toBe(307);
      const csp = response.headers.get('Content-Security-Policy');
      expect(csp).toMatch(/script-src 'self' 'nonce-[A-Za-z0-9+/=]+' 'strict-dynamic'/);
    });
  });
});
