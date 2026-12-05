import { safeNextPath } from './safe-redirect';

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
