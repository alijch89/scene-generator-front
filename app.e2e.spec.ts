import { expect, test } from '@playwright/test';

const PUBLIC_ROUTES = [
  '/',
  '/features',
  '/how',
  '/pricing',
  '/faq',
  '/contact',
  '/privacy',
  '/terms',
] as const;

const PROTECTED_ROUTES = [
  '/dashboard',
  '/children',
  '/wizard',
  '/library',
  '/admin',
  '/admin/users',
] as const;

test.describe('public and anonymous browser journeys', () => {
  test('renders the public landing page and exposes the registration CTA', async ({ page }) => {
    await page.route('https://trustseal.enamad.ir/**', (route) => route.abort());
    await page.goto('/');

    const main = page.getByRole('main');
    await expect(
      main.getByRole('heading', { level: 1, name: 'قصه‌ای که کودکتان قهرمان آن است.' }),
    ).toBeVisible();
    await main.getByRole('link', { name: 'ساخت حساب رایگان', exact: true }).click();
    await expect(page).toHaveURL(/\/register$/);
    await expect(page.getByRole('heading', { name: 'حساب خانوادگی بسازید' })).toBeVisible();
  });

  test('renders every public page cleanly at phone width without horizontal overflow', async ({
    page,
  }) => {
    await page.route('https://trustseal.enamad.ir/**', (route) => route.abort());
    await page.setViewportSize({ width: 390, height: 844 });

    for (const route of PUBLIC_ROUTES) {
      const response = await page.goto(route);
      expect(response?.status(), `HTTP status for ${route}`).toBeLessThan(400);
      await expect(page.getByRole('main')).toBeVisible();
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, `horizontal overflow on ${route}`).toBeLessThanOrEqual(0);
    }
  });

  test('optimizes packaged PNGs and rejects images outside the allowlist', async ({ request }) => {
    for (const url of ['/logo.png', '/topics/teamwork-v2.png']) {
      const response = await request.get('/_next/image', {
        params: { url, w: 128, q: 75 },
        headers: { Accept: 'image/webp' },
      });
      expect(response.ok()).toBeTruthy();
      expect(response.headers()['content-type']).toBe('image/webp');
    }

    const response = await request.get('/_next/image', {
      params: { url: '/og.png', w: 128, q: 75 },
    });
    expect(response.status()).toBe(400);
  });

  test('redirects an anonymous visitor from every protected area to login', async ({ page }) => {
    for (const route of PROTECTED_ROUTES) {
      await page.goto(route);
      await expect(page).toHaveURL(
        new RegExp(`/login\\?reason=expired&next=${encodeURIComponent(route)}$`),
      );
      await expect(page.getByRole('heading', { name: 'خوش آمدید' })).toBeVisible();
    }
  });

  test('shows browser validation before submitting an incomplete login form', async ({ page }) => {
    await page.goto('/login');

    await page.getByRole('button', { name: 'ورود' }).click();
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.locator('input[name="phone"]')).toBeVisible();
    await expect(page.locator('input[name="phone"]')).toHaveAttribute('required', '');
  });

  test('reveals a password when the eye beside the field is pressed', async ({ page }) => {
    await page.goto('/login');

    const field = page.locator('input[name="password"]');
    await expect(field).toHaveAttribute('type', 'password');
    await page.getByRole('button', { name: 'نمایش گذرواژه' }).click();
    await expect(field).toHaveAttribute('type', 'text');
    await page.getByRole('button', { name: 'پنهان کردن گذرواژه' }).click();
    await expect(field).toHaveAttribute('type', 'password');
  });

  test('enforces per-request nonce CSP without unsafe-inline in production and hydrates with zero violations (SEC-2026-019)', async ({
    page,
  }) => {
    await page.route('https://trustseal.enamad.ir/**', (route) => route.abort());

    const violations: string[] = [];
    const pageErrors: string[] = [];
    await page.addInitScript(() => {
      document.addEventListener('securitypolicyviolation', (event) => {
        (window as unknown as { __cspViolations?: string[] }).__cspViolations ??= [];
        (window as unknown as { __cspViolations: string[] }).__cspViolations.push(
          `${event.effectiveDirective}:${event.blockedURI}`,
        );
      });
    });
    page.on('pageerror', (err) => pageErrors.push(err.message));

    const firstResponse = await page.goto('/login');
    expect(firstResponse?.status()).toBe(200);
    const firstCsp = firstResponse?.headers()['content-security-policy'] ?? '';
    const firstScriptSrc = firstCsp
      .split(';')
      .map((part) => part.trim())
      .find((part) => part.startsWith('script-src '));
    expect(firstScriptSrc).toMatch(
      /^script-src 'self' 'nonce-[A-Za-z0-9+/=]+' 'strict-dynamic'$/,
    );
    expect(firstScriptSrc).not.toContain('unsafe-inline');
    expect(firstScriptSrc).not.toContain('unsafe-eval');

    // Interactive React hydration works under the strict nonce CSP.
    await page.getByRole('button', { name: 'نمایش گذرواژه' }).click();
    await expect(page.locator('input[name="password"]')).toHaveAttribute(
      'type',
      'text',
    );

    const recorded = await page.evaluate(
      () =>
        (window as unknown as { __cspViolations?: string[] }).__cspViolations ??
        [],
    );
    violations.push(...recorded);
    expect(violations).toEqual([]);
    expect(pageErrors).toEqual([]);

    // Second navigation receives a fresh, distinct nonce.
    const secondResponse = await page.goto('/');
    expect(secondResponse?.status()).toBe(200);
    const secondCsp = secondResponse?.headers()['content-security-policy'] ?? '';
    expect(secondCsp).not.toBe(firstCsp);
    expect(secondCsp).toMatch(
      /script-src 'self' 'nonce-[A-Za-z0-9+/=]+' 'strict-dynamic'/,
    );
  });
});
