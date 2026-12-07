import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CreateAdminDrawer } from './create-admin-drawer';

const router = { refresh: jest.fn(), push: jest.fn() };
jest.mock('next/navigation', () => ({ useRouter: () => router }));

beforeAll(() => {
  HTMLDialogElement.prototype.showModal ??= function () {
    this.setAttribute('open', '');
  };
  HTMLDialogElement.prototype.close ??= function () {
    this.removeAttribute('open');
  };
});

describe('CreateAdminDrawer (SEC-2026-020)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (global.fetch as jest.Mock).mockReset();
  });

  it('submits POST /admin/users/admins with bounded password length and shows the created profile link', async () => {
    (global.fetch as jest.Mock).mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          id: 'new-admin-1',
          fullName: 'مریم رضایی',
          phone: '09123456789',
          role: 'Admin',
          roles: ['Admin'],
          status: 'ACTIVE',
          phoneVerified: true,
          createdAt: '2026-10-22T10:00:00.000Z',
          lastActiveAt: null,
          childCount: 0,
          storyCount: 0,
        }),
        { status: 201, headers: { 'content-type': 'application/json' } },
      ),
    );

    const user = userEvent.setup();
    render(<CreateAdminDrawer />);

    await user.click(screen.getByRole('button', { name: '+ افزودن مدیر' }));
    const dialog = screen.getByRole('dialog', { name: 'افزودن مدیر جدید' });

    const passwordInput = within(dialog).getByLabelText('گذرواژهٔ موقت');
    expect(passwordInput).toHaveAttribute('maxLength', '128');

    await user.type(
      within(dialog).getByLabelText('نام و نام خانوادگی'),
      'مریم رضایی',
    );
    await user.type(within(dialog).getByLabelText('شمارهٔ موبایل'), '09123456789');
    await user.type(passwordInput, 'temp-admin-password');
    await user.click(
      within(dialog).getByRole('button', { name: 'ساخت حساب مدیر' }),
    );

    await waitFor(() => expect(router.refresh).toHaveBeenCalledTimes(1));
    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/admin/users/admins'),
      expect.objectContaining({
        method: 'POST',
        credentials: 'include',
        headers: expect.objectContaining({ 'x-csrf-protection': '1' }),
        body: JSON.stringify({
          fullName: 'مریم رضایی',
          phone: '09123456789',
          password: 'temp-admin-password',
        }),
      }),
    );
    expect(
      within(dialog).getByRole('link', { name: /مشاهدهٔ پروندهٔ مدیر/ }),
    ).toHaveAttribute('href', '/admin/users/new-admin-1');
  });

  it('surfaces backend conflict errors inside the drawer', async () => {
    (global.fetch as jest.Mock).mockResolvedValueOnce(
      new Response(
        JSON.stringify({ message: 'این شمارهٔ موبایل قبلاً ثبت شده است' }),
        { status: 409, headers: { 'content-type': 'application/json' } },
      ),
    );

    const user = userEvent.setup();
    render(<CreateAdminDrawer />);

    await user.click(screen.getByRole('button', { name: '+ افزودن مدیر' }));
    const dialog = screen.getByRole('dialog', { name: 'افزودن مدیر جدید' });

    await user.type(
      within(dialog).getByLabelText('نام و نام خانوادگی'),
      'مریم رضایی',
    );
    await user.type(within(dialog).getByLabelText('شمارهٔ موبایل'), '09123456789');
    await user.type(
      within(dialog).getByLabelText('گذرواژهٔ موقت'),
      'temp-admin-password',
    );
    await user.click(
      within(dialog).getByRole('button', { name: 'ساخت حساب مدیر' }),
    );

    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'این شمارهٔ موبایل قبلاً ثبت شده است',
    );
    expect(router.refresh).not.toHaveBeenCalled();
  });

  it('clears the entered temporary password and fields when closed', async () => {
    const user = userEvent.setup();
    render(<CreateAdminDrawer />);

    await user.click(screen.getByRole('button', { name: '+ افزودن مدیر' }));
    const dialog = screen.getByRole('dialog', { name: 'افزودن مدیر جدید' });

    await user.type(
      within(dialog).getByLabelText('نام و نام خانوادگی'),
      'مریم رضایی',
    );
    await user.type(within(dialog).getByLabelText('شمارهٔ موبایل'), '09123456789');
    await user.type(
      within(dialog).getByLabelText('گذرواژهٔ موقت'),
      'temp-secret-password',
    );

    const closeButtons = within(dialog).getAllByRole('button', { name: 'بستن' });
    await user.click(closeButtons[closeButtons.length - 1]);

    await user.click(screen.getByRole('button', { name: '+ افزودن مدیر' }));
    const reopened = screen.getByRole('dialog', { name: 'افزودن مدیر جدید' });
    expect(within(reopened).getByLabelText('نام و نام خانوادگی')).toHaveValue('');
    expect(within(reopened).getByLabelText('شمارهٔ موبایل')).toHaveValue('');
    expect(within(reopened).getByLabelText('گذرواژهٔ موقت')).toHaveValue('');
  });
});
