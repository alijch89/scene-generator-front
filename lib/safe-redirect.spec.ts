import { safeNextPath, safePayUrl } from './safe-redirect';

describe('safeNextPath (SEC-2026-006)', () => {
  it('keeps ordinary in-app paths, queries, and fragments', () => {
    expect(safeNextPath('/library')).toBe('/library');
    expect(safeNextPath('/stories/abc?page=2')).toBe('/stories/abc?page=2');
    expect(safeNextPath('/stories/abc?page=2#reader')).toBe(
      '/stories/abc?page=2#reader',
    );
  });

  it.each([
    ['//evil.example', 'protocol-relative absolute URL'],
    ['///evil.example', 'triple-slash protocol-relative URL'],
    ['/.//evil.example', 'dot-segment collapsing to //'],
    ['/a/..//evil.example', 'parent-segment collapsing to //'],
    ['/\\evil.example', 'backslash form some browsers read as //'],
    ['/library\\..\\evil', 'embedded backslash'],
    ['/\t/evil.example/phish', 'tab stripped by WHATWG URL parser (%09)'],
    ['/\n/evil.example/phish', 'LF stripped by WHATWG URL parser (%0a)'],
    ['/\r/evil.example/phish', 'CR stripped by WHATWG URL parser (%0d)'],
    ['/\u0000/evil.example', 'NUL control character'],
    ['/library\u007f', 'DEL control character'],
    ['https://evil.example', 'fully qualified URL'],
    ['javascript:alert(1)', 'javascript scheme'],
    ['evil.example', 'bare host'],
    [' /library', 'leading space'],
    ['', 'empty string'],
  ])('drops %j (%s)', (value) => {
    expect(safeNextPath(value)).toBeUndefined();
  });

  it('drops decoded control-character query parameter payloads', () => {
    const decoded = decodeURIComponent('/%09/evil.example/phish');
    expect(decoded).toBe('/\t/evil.example/phish');
    expect(safeNextPath(decoded)).toBeUndefined();
  });

  it('drops non-string values', () => {
    expect(safeNextPath(undefined)).toBeUndefined();
    expect(safeNextPath(null)).toBeUndefined();
    expect(safeNextPath(['/library'])).toBeUndefined();
  });
});

describe('safePayUrl (SEC-2026-016)', () => {
  const originalNodeEnv = process.env.NODE_ENV;

  afterEach(() => {
    Object.defineProperty(process.env, 'NODE_ENV', {
      value: originalNodeEnv,
      configurable: true,
      writable: true,
    });
  });

  it('accepts absolute HTTPS payment gateway URLs', () => {
    expect(
      safePayUrl(
        'https://payment.zarinpal.com/pg/StartPay/A00000000000000000000000000000000001',
      ),
    ).toBe(
      'https://payment.zarinpal.com/pg/StartPay/A00000000000000000000000000000000001',
    );
    expect(
      safePayUrl('https://bank.example/pay?amount=4990000&order=ord-1'),
    ).toBe('https://bank.example/pay?amount=4990000&order=ord-1');
  });

  it('allows HTTP on loopback hosts even in production and blocks non-loopback HTTP in production', () => {
    Object.defineProperty(process.env, 'NODE_ENV', {
      value: 'production',
      configurable: true,
      writable: true,
    });

    expect(safePayUrl('http://localhost:3099/pay?order=1')).toBe(
      'http://localhost:3099/pay?order=1',
    );
    expect(safePayUrl('http://127.0.0.1:3099/pay?order=1')).toBe(
      'http://127.0.0.1:3099/pay?order=1',
    );
    expect(safePayUrl('http://[::1]:3099/pay?order=1')).toBe(
      'http://[::1]:3099/pay?order=1',
    );
    expect(safePayUrl('http://bank.example/pay?order=1')).toBeUndefined();
    expect(
      safePayUrl('http://127.0.0.1.evil.example/pay?order=1'),
    ).toBeUndefined();
  });

  it('allows HTTP in non-production environments and honors explicit allowHttp', () => {
    Object.defineProperty(process.env, 'NODE_ENV', {
      value: 'development',
      configurable: true,
      writable: true,
    });

    expect(safePayUrl('http://bank.local:8080/pay')).toBe(
      'http://bank.local:8080/pay',
    );
    expect(
      safePayUrl('http://localhost:3099/pay', { allowHttp: false }),
    ).toBeUndefined();
  });

  it.each([
    ['javascript:alert(1)', 'javascript scheme'],
    ['JAVASCRIPT:alert(1)', 'uppercase javascript scheme'],
    ['java\tscript:alert(1)', 'tab-obfuscated javascript scheme'],
    ['data:text/html,<script>alert(1)</script>', 'data URI'],
    ['vbscript:msgbox(1)', 'vbscript scheme'],
    ['blob:https://payment.zarinpal.com/abc', 'blob scheme'],
    ['file:///etc/passwd', 'file scheme'],
    ['ftp://bank.example/pay', 'ftp scheme'],
    ['//evil.example/pay', 'protocol-relative URL'],
    ['/stories/123/pay', 'relative app path'],
    ['payment.zarinpal.com/pg', 'missing protocol'],
    ['https://user:pass@payment.zarinpal.com/pg', 'embedded credentials'],
    ['https://payment.zarinpal.com/pg\\evil', 'backslash'],
    ['https://payment.zarinpal.com/pg\r\nSet-Cookie: a=1', 'CRLF injection'],
    [' https://payment.zarinpal.com/pg', 'leading whitespace'],
    ['', 'empty string'],
  ])('rejects %j (%s)', (value) => {
    expect(safePayUrl(value)).toBeUndefined();
  });

  it('rejects non-string values', () => {
    expect(safePayUrl(undefined)).toBeUndefined();
    expect(safePayUrl(null)).toBeUndefined();
    expect(safePayUrl(123)).toBeUndefined();
    expect(safePayUrl({ href: 'https://payment.zarinpal.com' })).toBeUndefined();
  });
});
