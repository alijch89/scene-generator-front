import { render, screen } from '@testing-library/react';
import type { AdminPage, AdminUserRow } from '@/lib/types';

const mockRequireAdmin = jest.fn();
const mockSapiGet = jest.fn();

jest.mock('next/navigation', () => ({
  useRouter: () => ({ refresh: jest.fn(), push: jest.fn() }),
}));

jest.mock('@/lib/dal', () => ({
  requireAdmin: (...args: unknown[]) => mockRequireAdmin(...args),
  sapi: {
    get: (...args: unknown[]) => mockSapiGet(...args),
  },
}));

import AdminUsersPage from './page';

const emptyPage: AdminPage<AdminUserRow> = {
  total: 0,
  page: 1,
  pageCount: 1,
  items: [],
};

describe('AdminUsersPage CreateAdminDrawer RBAC (SEC-2026-020)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('shows the "+ افزودن مدیر" button only to SuperAdmin', async () => {
    mockRequireAdmin.mockResolvedValueOnce({
      id: 'super-1',
      roles: ['SuperAdmin'],
    });
    mockSapiGet.mockResolvedValueOnce(emptyPage);

    const superEl = await AdminUsersPage({
      params: Promise.resolve({}),
      searchParams: Promise.resolve({}),
    });
    const { unmount } = render(superEl);
    expect(
      screen.getByRole('button', { name: '+ افزودن مدیر' }),
    ).toBeInTheDocument();
    unmount();

    mockRequireAdmin.mockResolvedValueOnce({
      id: 'admin-1',
      roles: ['Admin'],
    });
    mockSapiGet.mockResolvedValueOnce(emptyPage);

    const adminEl = await AdminUsersPage({
      params: Promise.resolve({}),
      searchParams: Promise.resolve({}),
    });
    render(adminEl);
    expect(
      screen.queryByRole('button', { name: '+ افزودن مدیر' }),
    ).not.toBeInTheDocument();
  });
});
