import { render, screen, within } from '@testing-library/react';
import type { TransactionsDto } from '@/lib/types';

const mockSapiGet = jest.fn();

jest.mock('next/navigation', () => ({
  useRouter: () => ({ refresh: jest.fn(), push: jest.fn() }),
}));

jest.mock('@/lib/dal', () => ({
  sapi: {
    get: (...args: unknown[]) => mockSapiGet(...args),
  },
}));

import TransactionsPage from './page';

describe('TransactionsPage (SEC-2026-016)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (global.fetch as jest.Mock).mockReset();
  });

  it('hides payment actions for deleted stories (storyId: null), keeps paid invoices, and uses POST buttons instead of /pay links', async () => {
    const data: TransactionsDto = {
      summary: { paidCount: 1, paidTotal: 4_990_000 },
      items: [
        {
          id: 'order-paid-deleted',
          storyId: null,
          amount: 4_990_000,
          currency: 'IRR',
          status: 'PAID',
          paymentRef: '998877',
          paidAt: '2026-10-22T10:05:00.000Z',
          createdAt: '2026-10-22T10:00:00.000Z',
          storyTitle: null,
          storyStatus: null,
        },
        {
          id: 'order-failed-deleted',
          storyId: null,
          amount: 4_990_000,
          currency: 'IRR',
          status: 'FAILED',
          paymentRef: null,
          paidAt: null,
          createdAt: '2026-10-21T10:00:00.000Z',
          storyTitle: null,
          storyStatus: null,
        },
        {
          id: 'order-pending-deleted',
          storyId: null,
          amount: 6_990_000,
          currency: 'IRR',
          status: 'PENDING',
          paymentRef: null,
          paidAt: null,
          createdAt: '2026-10-20T10:00:00.000Z',
          storyTitle: null,
          storyStatus: null,
        },
        {
          id: 'order-cancelled-active',
          storyId: 'story-active',
          amount: 6_990_000,
          currency: 'IRR',
          status: 'CANCELLED',
          paymentRef: null,
          paidAt: null,
          createdAt: '2026-10-19T10:00:00.000Z',
          storyTitle: 'قصهٔ فعال',
          storyStatus: 'AWAITING_PAYMENT',
        },
      ],
    };

    mockSapiGet.mockResolvedValueOnce(data);

    const element = await TransactionsPage();
    const { container } = render(element);

    expect(container.innerHTML).not.toContain('/stories/null/pay');
    expect(container.innerHTML).not.toContain('/stories/story-active/pay');

    const rows = screen.getAllByRole('row').slice(1);
    expect(rows).toHaveLength(4);

    // PAID with deleted story still exposes its invoice link.
    expect(
      within(rows[0]).getByRole('link', { name: 'دریافت فاکتور' }),
    ).toHaveAttribute('href', '/transactions/order-paid-deleted/invoice');

    // FAILED and PENDING with deleted story render neither a pay button nor a /pay link.
    expect(within(rows[1]).queryByRole('button')).not.toBeInTheDocument();
    expect(within(rows[1]).queryByRole('link')).not.toBeInTheDocument();
    expect(rows[1]).toHaveTextContent('—');

    expect(within(rows[2]).queryByRole('button')).not.toBeInTheDocument();
    expect(within(rows[2]).queryByRole('link')).not.toBeInTheDocument();
    expect(rows[2]).toHaveTextContent('—');

    // Active unpaid story uses an explicit POST button, never a GET link.
    expect(
      within(rows[3]).getByRole('button', { name: 'پرداخت دوباره' }),
    ).toBeInTheDocument();
    expect(within(rows[3]).queryByRole('link')).not.toBeInTheDocument();
  });
});
