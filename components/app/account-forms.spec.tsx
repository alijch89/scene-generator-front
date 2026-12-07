import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { SessionDto } from '@/lib/types';

const router = {
  replace: jest.fn(),
  refresh: jest.fn(),
};
const mockRevokeOtherSessions = jest.fn();

jest.mock('next/navigation', () => ({
  useRouter: () => router,
}));

jest.mock('@/lib/actions/account', () => ({
  changePassword: jest.fn(),
  revokeOtherSessions: (...args: unknown[]) => mockRevokeOtherSessions(...args),
  revokeSession: jest.fn(),
  updateNotificationPrefs: jest.fn(),
  updateProfile: jest.fn(),
}));

import { DeleteAccountButton, SessionList } from './account-forms';

const sessions: SessionDto[] = [
  {
    id: 'session-current',
    device: 'Mozilla/5.0 (X11; Linux x86_64) Chrome/120.0',
    ip: '203.0.113.10',
    createdAt: '2026-10-22T10:00:00.000Z',
    current: true,
  },
];

describe('SessionList logout-all flow (SEC-2026-017)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('navigates directly to /login once revokeOtherSessions succeeds and clears cookies', async () => {
    mockRevokeOtherSessions.mockResolvedValueOnce({
      tone: 'success',
      text: 'از همهٔ دستگاه‌ها خارج شدید.',
    });

    const user = userEvent.setup();
    render(<SessionList sessions={sessions} />);

    await user.click(
      screen.getByRole('button', { name: 'خروج از همهٔ دستگاه‌ها' }),
    );

    await waitFor(() => {
      expect(router.replace).toHaveBeenCalledWith('/login');
      expect(router.refresh).toHaveBeenCalled();
    });
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('shows an error alert and stays on settings when revokeOtherSessions fails', async () => {
    mockRevokeOtherSessions.mockResolvedValueOnce({
      tone: 'error',
      text: 'خروج ممکن نشد.',
    });

    const user = userEvent.setup();
    render(<SessionList sessions={sessions} />);

    await user.click(
      screen.getByRole('button', { name: 'خروج از همهٔ دستگاه‌ها' }),
    );

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'خروج ممکن نشد.',
    );
    expect(router.replace).not.toHaveBeenCalled();
    expect(
      screen.getByRole('button', { name: 'خروج از همهٔ دستگاه‌ها' }),
    ).toBeEnabled();
  });
});

describe('DeleteAccountButton password length bound (SEC-2026-020)', () => {
  beforeAll(() => {
    HTMLDialogElement.prototype.showModal ??= function () {
      this.setAttribute('open', '');
    };
    HTMLDialogElement.prototype.close ??= function () {
      this.removeAttribute('open');
    };
  });

  it('caps the password confirmation input at 128 characters', async () => {
    const user = userEvent.setup();
    render(<DeleteAccountButton />);

    await user.click(screen.getByRole('button', { name: 'پاک کردن حساب' }));
    const passwordInput = screen.getByLabelText('گذرواژه');
    expect(passwordInput).toHaveAttribute('maxLength', '128');
  });
});
