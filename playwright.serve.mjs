import { spawn, spawnSync } from 'node:child_process';
import { cpSync, existsSync, rmSync } from 'node:fs';
import { join } from 'node:path';

const distDir = process.env.NEXT_DIST_DIR || '.next-e2e';
const port = process.env.E2E_PORT || '3101';
const root = process.cwd();
const nextBin = join(root, 'node_modules', '.bin', 'next');

const env = {
  ...process.env,
  NODE_ENV: 'production',
  NEXT_TELEMETRY_DISABLED: '1',
  NEXT_DIST_DIR: distDir,
  PORT: port,
  HOSTNAME: '127.0.0.1',
};

// Build into the isolated dist directory so Playwright tests real compiled
// production bundles (including production CSP without unsafe-eval) without
// next-dev Fast Refresh races or modifying AGENTS.md.
const build = spawnSync(nextBin, ['build', '--webpack'], {
  cwd: root,
  env,
  stdio: 'inherit',
});
if (build.status !== 0) {
  process.exit(build.status ?? 1);
}

const standaloneRoot = join(root, distDir, 'standalone');
const staticSrc = join(root, distDir, 'static');
const staticDst = join(standaloneRoot, distDir, 'static');
const publicSrc = join(root, 'public');
const publicDst = join(standaloneRoot, 'public');

rmSync(staticDst, { recursive: true, force: true });
cpSync(staticSrc, staticDst, { recursive: true });
if (existsSync(publicSrc)) {
  rmSync(publicDst, { recursive: true, force: true });
  cpSync(publicSrc, publicDst, { recursive: true });
}

const server = spawn(process.execPath, [join(standaloneRoot, 'server.js')], {
  cwd: standaloneRoot,
  env,
  stdio: 'inherit',
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    server.kill(signal);
  });
}

server.on('exit', (code) => {
  process.exit(code ?? 0);
});
