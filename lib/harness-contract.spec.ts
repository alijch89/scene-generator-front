import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { AUTH_E2E_ENV, PUBLIC_E2E_ENV } from '@/playwright.env';

const ROOT = process.cwd();
const EXEMPT_ENV_KEYS = new Set([
  // Managed by Next.js / Jest runtime itself; never a developer `.env` feature switch.
  'NODE_ENV',
]);

function walkSourceFiles(dir: string): string[] {
  const entries = readdirSync(dir);
  const files: string[] = [];
  for (const entry of entries) {
    if (entry === 'node_modules' || entry.startsWith('.next')) continue;
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      files.push(...walkSourceFiles(full));
    } else if (/\.(ts|tsx)$/.test(entry) && !/\.(spec|test)\.(ts|tsx)$/.test(entry)) {
      files.push(full);
    }
  }
  return files;
}

describe('test harness contract', () => {
  it('runs typecheck without incremental cache and includes browser suites in gate', () => {
    const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')) as {
      scripts: Record<string, string>;
    };

    expect(pkg.scripts.typecheck).toContain('--incremental false');
    expect(pkg.scripts.gate).toBe(
      'npm run typecheck && npm run lint && npm run test:unit && npm run test:integration && npm run e2e && npm run e2e:auth',
    );
  });

  it('disables server reuse and pins every app env var in playwright.server.ts', () => {
    const serverSource = readFileSync(join(ROOT, 'playwright.server.ts'), 'utf8');
    expect(serverSource).toContain('reuseExistingServer: false');
    expect(serverSource).toContain("colorScheme: 'light'");

    const dirs = ['app', 'components', 'lib'].map((d) => join(ROOT, d));
    const files = [
      ...dirs.flatMap(walkSourceFiles),
      join(ROOT, 'next.config.ts'),
      join(ROOT, 'proxy.ts'),
    ];

    const usedEnvKeys = new Set<string>();
    const envPattern = /\bprocess\.env\.([A-Z0-9_]+)/g;
    for (const file of files) {
      const text = readFileSync(file, 'utf8');
      for (const match of text.matchAll(envPattern)) {
        const key = match[1];
        if (key && !EXEMPT_ENV_KEYS.has(key)) usedEnvKeys.add(key);
      }
    }

    expect(usedEnvKeys.size).toBeGreaterThan(0);
    for (const key of usedEnvKeys) {
      expect(PUBLIC_E2E_ENV).toHaveProperty(key);
      expect(AUTH_E2E_ENV).toHaveProperty(key);
    }
  });
});
