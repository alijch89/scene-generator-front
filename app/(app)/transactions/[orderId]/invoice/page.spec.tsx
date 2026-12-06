import { render, screen } from '@testing-library/react';
import type { OrderDto } from '@/lib/types';

const mockVerifySession = jest.fn();
const mockSapiGet = jest.fn();

jest.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND');
  },
  useRouter: () => ({ refresh: jest.fn(), push: jest.fn() }),
}));

jest.mock('@/lib/dal', () => ({
  verifySession: (...args: unknown[]) => mockVerifySession(...args),
  sapi: {
    get: (...args: unknown[]) => mockSapiGet(...args),
  },
}));

import InvoicePage from './page';

const baseOrder: OrderDto = {
  id: 'order-1',
  storyId: 'story-1',
  amount: 4_990_000,
  currency: 'IRR',
  status: 'FAILED',
  paymentRef: null,
  paidAt: null,
  createdAt: '2026-10-22T10:00:00.000Z',
};

describe('InvoicePage (SEC-2026-016)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockVerifySession.mockResolvedValue({
      id: 'parent-1',
      fullName: 'والد نمونه',
      phone: '09123456789',
      roles: ['User'],
    });
  });

  it('hides the pay action when an unpaid order references a deleted story (storyId: null)', async () => {
    mockSapiGet.mockResolvedValueOnce({
      ...baseOrder,
      status: 'FAILED',
      storyId: null,
    });

    const element = await InvoicePage({
      params: Promise.resolve({ orderId: 'order-1' }),
      searchParams: Promise.resolve({}),
    });
    const { container } = render(element);

    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(container.innerHTML).not.toContain('/stories/null/pay');
    expect(
      screen.getByRole('link', { name: 'صورت‌حساب' }),
    ).toHaveAttribute('href', '/transactions');
  });

  it('renders an explicit POST button instead of a GET /pay link when an unpaid order still has a story', async () => {
    mockSapiGet.mockResolvedValueOnce({
      ...baseOrder,
      status: 'PENDING',
      storyId: 'story-1',
    });

    const element = await InvoicePage({
      params: Promise.resolve({ orderId: 'order-1' }),
      searchParams: Promise.resolve({}),
    });
    const { container } = render(element);

    expect(
      screen.getByRole('button', { name: 'ادامهٔ پرداخت' }),
    ).toBeInTheDocument();
    expect(container.innerHTML).not.toContain('/stories/story-1/pay');
  });
});
