import { readFileSync } from 'node:fs';
import { join } from 'node:path';

describe('Frontend README architectural and env parity (SEC-2026-026)', () => {
  const readme = readFileSync(join(process.cwd(), 'README.md'), 'utf8');

  it('links to the real backend directory and documents active runtime env vars and scripts', () => {
    expect(readme).toContain('../scene-generator-back/README.md');
    expect(readme).toContain('`INTERNAL_API_TOKEN`');
    expect(readme).toContain('`NEXT_PUBLIC_API_URL`');
    expect(readme).toContain('`INTERNAL_API_URL`');
    expect(readme).toContain('/api/v1');
    expect(readme).toContain('`npm run e2e:auth`');
    expect(readme).toContain('`npm run gate`');
    expect(readme).toContain('CSP');
  });

  it('removes outdated claims about paths, Google Fonts, simulator payments, and legacy E2E flags', () => {
    expect(readme).not.toContain('../scene-generator-backend/README.md');
    expect(readme).not.toContain('next/font/google');
    expect(readme).not.toContain('FULL_STACK_E2E');
    expect(readme).not.toContain('پرداخت آزمایشی محلی');
    expect(readme).not.toContain('Next.js 16.3');
  });
});
