import { expect, test } from '@playwright/test';

const XSS_PAYLOAD = '<script>alert(1)</script>';

test.describe('authenticated full-stack browser journeys', () => {
  test('registers, signs in, persists profile, renders script payload as text, and enforces role boundary', async ({
    page,
  }) => {
    const phone = `09${String(Date.now()).slice(-9)}`;
    const password = 'browser-journey-password';
    let dialogFired = false;
    page.on('dialog', () => {
      dialogFired = true;
    });

    await page.goto('/register');
    await page.getByPlaceholder('09123456789').fill(phone);
    await page.getByPlaceholder('سحر رضایی').fill('والد مرورگر');
    await page.getByPlaceholder('حداقل ۸ نویسه').fill(password);
    await page.getByPlaceholder('••••••••').fill(password);
    await page.getByRole('button', { name: 'ساخت حساب' }).click();

    await expect(page).toHaveURL(/\/dashboard$/, { timeout: 10_000 });

    await page.context().clearCookies();
    await page.goto('/login');
    await page.locator('input[name="phone"]').fill(phone);
    await page.locator('input[name="password"]').fill(password);
    await page.getByRole('button', { name: 'ورود', exact: true }).click();
    await expect(page).toHaveURL(/\/dashboard$/, { timeout: 10_000 });

    await page.goto('/profile');
    await expect(page.getByRole('heading', { name: 'پروفایل' })).toBeVisible();
    const fullName = page.locator('input[name="fullName"]');
    await expect(fullName).toHaveValue('والد مرورگر');

    await fullName.fill(XSS_PAYLOAD);
    await page.getByRole('button', { name: 'ذخیرهٔ تغییرات' }).click();
    await expect(page.getByText('تغییرات ذخیره شد.')).toBeVisible();
    await page.reload();
    await expect(fullName).toHaveValue(XSS_PAYLOAD);

    await page.goto('/dashboard');
    await expect(page.getByRole('heading', { level: 1 })).toContainText(XSS_PAYLOAD);
    expect(dialogFired).toBe(false);

    // Parent sessions must never enter the admin area.
    await page.goto('/admin');
    await expect(page).toHaveURL(/\/dashboard$/);
  });
});
