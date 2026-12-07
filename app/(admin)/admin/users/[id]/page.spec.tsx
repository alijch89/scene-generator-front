import { render, screen } from '@testing-library/react';
import type { AdminUserDetailDto } from '@/lib/types';

const mockRequireAdmin = jest.fn();
const mockSapiGet = jest.fn();

jest.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND');
  },
  useRouter: () => ({ refresh: jest.fn(), push: jest.fn() }),
}));

jest.mock('@/lib/dal', () => ({
  requireAdmin: (...args: unknown[]) => mockRequireAdmin(...args),
  sapi: {
    get: (...args: unknown[]) => mockSapiGet(...args),
  },
}));

import AdminUserDetailPage from './page';

const targetUser = (
  overrides: Partial<AdminUserDetailDto> = {},
): AdminUserDetailDto => ({
  id: 'target-1',
  fullName: 'سارا احمدی',
  phone: '09123456789',
  roles: ['Admin'],
  role: 'Admin',
  status: 'ACTIVE',
  phoneVerified: true,
  phoneVerifiedAt: '2026-10-01T10:00:00.000Z',
  mustChangePassword: false,
  createdAt: '2026-10-01T10:00:00.000Z',
  lastActiveAt: '2026-10-20T10:00:00.000Z',
  activeSessions: 1,
  paidTotal: 0,
  paidCount: 0,
  storyStatuses: {
    DRAFT: 0,
    AWAITING_PAYMENT: 0,
    GENERATING: 0,
    READY: 0,
    FAILED: 0,
  },
  children: [],
  recentStories: [],
  ...overrides,
});

describe('AdminUserDetailPage status control RBAC (SEC-2026-020)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('shows UserStatusButton to SuperAdmin when viewing an Admin profile', async () => {
    mockRequireAdmin.mockResolvedValueOnce({
      id: 'super-1',
      roles: ['SuperAdmin'],
    });
    mockSapiGet.mockResolvedValueOnce(
      targetUser({ id: 'admin-2', role: 'Admin', roles: ['Admin'] }),
    );

    const element = await AdminUserDetailPage({
      params: Promise.resolve({ id: 'admin-2' }),
      searchParams: Promise.resolve({}),
    });
    render(element);

    expect(
      screen.getByRole('button', { name: 'غیرفعال کردن حساب' }),
    ).toBeInTheDocument();
  });

  it('hides UserStatusButton from plain Admin when viewing another Admin profile', async () => {
    mockRequireAdmin.mockResolvedValueOnce({
      id: 'admin-1',
      roles: ['Admin'],
    });
    mockSapiGet.mockResolvedValueOnce(
      targetUser({ id: 'admin-2', role: 'Admin', roles: ['Admin'] }),
    );

    const element = await AdminUserDetailPage({
      params: Promise.resolve({ id: 'admin-2' }),
      searchParams: Promise.resolve({}),
    });
    render(element);

    expect(
      screen.queryByRole('button', { name: 'غیرفعال کردن حساب' }),
    ).not.toBeInTheDocument();
  });

  it('hides UserStatusButton on self and on SuperAdmin profiles', async () => {
    mockRequireAdmin.mockResolvedValueOnce({
      id: 'super-1',
      roles: ['SuperAdmin'],
    });
    mockSapiGet.mockResolvedValueOnce(
      targetUser({ id: 'super-1', role: 'SuperAdmin', roles: ['SuperAdmin'] }),
    );

    const selfEl = await AdminUserDetailPage({
      params: Promise.resolve({ id: 'super-1' }),
      searchParams: Promise.resolve({}),
    });
    const { unmount } = render(selfEl);
    expect(
      screen.queryByRole('button', { name: 'غیرفعال کردن حساب' }),
    ).not.toBeInTheDocument();
    unmount();

    mockRequireAdmin.mockResolvedValueOnce({
      id: 'super-1',
      roles: ['SuperAdmin'],
    });
    mockSapiGet.mockResolvedValueOnce(
      targetUser({ id: 'super-2', role: 'SuperAdmin', roles: ['SuperAdmin'] }),
    );

    const otherSuperEl = await AdminUserDetailPage({
      params: Promise.resolve({ id: 'super-2' }),
      searchParams: Promise.resolve({}),
    });
    render(otherSuperEl);
    expect(
      screen.queryByRole('button', { name: 'غیرفعال کردن حساب' }),
    ).not.toBeInTheDocument();
  });

  it('shows UserStatusButton to plain Admin when viewing a parent (User) profile', async () => {
    mockRequireAdmin.mockResolvedValueOnce({
      id: 'admin-1',
      roles: ['Admin'],
    });
    mockSapiGet.mockResolvedValueOnce(
      targetUser({ id: 'parent-1', role: 'User', roles: ['User'] }),
    );

    const element = await AdminUserDetailPage({
      params: Promise.resolve({ id: 'parent-1' }),
      searchParams: Promise.resolve({}),
    });
    render(element);

    expect(
      screen.getByRole('button', { name: 'غیرفعال کردن حساب' }),
    ).toBeInTheDocument();
  });
});
