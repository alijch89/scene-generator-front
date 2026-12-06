import { render, screen } from '@testing-library/react';
import type { OrderDto, OrderStatus } from '@/lib/types';

const mockSapiGet = jest.fn();

jest.mock('next/navigation', () => ({
  useRouter: () => ({ refresh: jest.fn(), push: jest.fn() }),
}));

jest.mock('@/lib/dal', () => ({
  sapi: {
    get: (...args: unknown[]) => mockSapiGet(...args),
  },
}));

import CheckoutPage from './page';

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

describe('CheckoutPage (SEC-2026-016)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (global.fetch as jest.Mock).mockReset();
  });

  it.each([
    ['FAILED', 'تلاش دوباره'],
    ['CANCELLED', 'بازگشت به پرداخت'],
    ['PENDING', 'ادامهٔ پرداخت'],
  ] as const)(
    'hides payment retry actions and never renders /stories/null/pay for %s orders with storyId: null',
    async (status, payButtonLabel) => {
      mockSapiGet.mockResolvedValueOnce({
        ...baseOrder,
        status,
        storyId: null,
      });

      const element = await CheckoutPage({
        params: Promise.resolve({ orderId: 'order-1' }),
        searchParams: Promise.resolve({}),
      });
      const { container } = render(element);

      expect(
        screen.queryByRole('button', { name: payButtonLabel }),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole('link', { name: payButtonLabel }),
      ).not.toBeInTheDocument();
      expect(container.innerHTML).not.toContain('/stories/null/');
    },
  );

  it('never renders /stories/null/generating for PAID orders whose story was deleted', async () => {
    mockSapiGet.mockResolvedValueOnce({
      ...baseOrder,
      status: 'PAID',
      storyId: null,
      paymentRef: '123456',
      paidAt: '2026-10-22T10:05:00.000Z',
    });

    const element = await CheckoutPage({
      params: Promise.resolve({ orderId: 'order-1' }),
      searchParams: Promise.resolve({}),
    });
    const { container } = render(element);

    expect(container.innerHTML).not.toContain('/stories/null/');
    expect(
      screen.getByRole('link', { name: 'دریافت فاکتور' }),
    ).toHaveAttribute('href', '/transactions/order-1/invoice');
  });

  it.each([
    ['FAILED', 'تلاش دوباره'],
    ['CANCELLED', 'بازگشت به پرداخت'],
    ['PENDING', 'ادامهٔ پرداخت'],
  ] as [OrderStatus, string][])(
    'renders an explicit POST button (not a GET /pay link) for %s orders with an existing story',
    async (status, payButtonLabel) => {
      mockSapiGet.mockResolvedValueOnce({
        ...baseOrder,
        status,
        storyId: 'story-1',
      });

      const element = await CheckoutPage({
        params: Promise.resolve({ orderId: 'order-1' }),
        searchParams: Promise.resolve({}),
      });
      const { container } = render(element);

      expect(
        screen.getByRole('button', { name: payButtonLabel }),
      ).toBeInTheDocument();
      expect(container.innerHTML).not.toContain('/stories/story-1/pay');
    },
  );

  it('does not offer a pay action for REFUNDED orders', async () => {
    mockSapiGet.mockResolvedValueOnce({
      ...baseOrder,
      status: 'REFUNDED',
      storyId: 'story-1',
    });

    const element = await CheckoutPage({
      params: Promise.resolve({ orderId: 'order-1' }),
      searchParams: Promise.resolve({}),
    });
    render(element);

    expect(
      screen.getByRole('heading', { name: 'وجه این سفارش بازگردانده شد' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});
