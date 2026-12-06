import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ApiError } from '@/lib/api';
import { browserNavigation } from '@/lib/payment-navigation';
import type { OrderDto, StoryDto, StoryProgressDto } from '@/lib/types';

const mockRedirect = jest.fn((target: string) => {
  throw new Error(`NEXT_REDIRECT:${target}`);
});
const mockNotFound = jest.fn(() => {
  throw new Error('NEXT_NOT_FOUND');
});
const mockRequireParent = jest.fn();
const mockSapiGet = jest.fn();

jest.mock('next/navigation', () => ({
  redirect: (target: string) => mockRedirect(target),
  notFound: () => mockNotFound(),
  unstable_rethrow: (err: unknown) => {
    if (err instanceof Error && err.message.startsWith('NEXT_')) throw err;
  },
  useRouter: () => ({ refresh: jest.fn(), push: jest.fn() }),
}));

jest.mock('@/lib/dal', () => ({
  requireParent: (...args: unknown[]) => mockRequireParent(...args),
  sapi: {
    get: (...args: unknown[]) => mockSapiGet(...args),
  },
}));

import PayPage from './page';

const baseStory: StoryDto = {
  id: 'story-1',
  childId: 'child-1',
  childName: 'آوا',
  title: 'ماجرای آوا',
  theme: 'TEAMWORK',
  length: 'SHORT',
  pageCount: 5,
  tone: 'CALM',
  style: 'WATERCOLOR',
  voice: 'MARYAM',
  topic: '',
  storyConsiderations: '',
  mode: 'video',
  artStyle: '',
  desiredMoral: null,
  nScenes: 6,
  ageRange: '5-8',
  additionalCharacters: [],
  status: 'AWAITING_PAYMENT',
  durationSec: null,
  isFavorite: false,
  readCount: 0,
  lastReadPage: 0,
  lastReadAt: null,
  failureReason: null,
  createdAt: '2026-10-22T10:00:00.000Z',
  readyAt: null,
};

const baseProgress: StoryProgressDto = {
  status: 'AWAITING_PAYMENT',
  failureReason: null,
  orderId: 'order-1',
  percent: 0,
  stages: [],
};

const baseOrder: OrderDto = {
  id: 'order-1',
  storyId: 'story-1',
  amount: 4_990_000,
  currency: 'IRR',
  status: 'PENDING',
  paymentRef: null,
  paidAt: null,
  createdAt: '2026-10-22T10:00:00.000Z',
};

describe('PayPage GET /stories/[id]/pay (SEC-2026-016)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (global.fetch as jest.Mock).mockReset();
    mockRequireParent.mockResolvedValue({ id: 'parent-1', roles: ['User'] });
  });

  it('never mutates orders on GET and requires an explicit POST click to start payment', async () => {
    const assignSpy = jest
      .spyOn(browserNavigation, 'assign')
      .mockImplementation(() => {});

    mockSapiGet
      .mockResolvedValueOnce(baseStory)
      .mockResolvedValueOnce(baseProgress)
      .mockResolvedValueOnce(baseOrder);

    const element = await PayPage({
      params: Promise.resolve({ id: 'story-1' }),
      searchParams: Promise.resolve({}),
    });
    render(element);

    // Only read-only GETs occurred during SSR render; no POST, no redirect.
    expect(mockRequireParent).toHaveBeenCalledTimes(1);
    expect(mockSapiGet).toHaveBeenCalledWith('/stories/story-1');
    expect(mockSapiGet).toHaveBeenCalledWith('/stories/story-1/progress');
    expect(mockSapiGet).toHaveBeenCalledWith('/orders/order-1');
    expect(mockRedirect).not.toHaveBeenCalled();
    expect(global.fetch).not.toHaveBeenCalled();

    expect(
      screen.getByRole('heading', { name: 'تأیید و پرداخت قصه' }),
    ).toBeInTheDocument();
    expect(screen.getByText('ماجرای آوا')).toBeInTheDocument();
    expect(screen.getByText('۴۹۹٬۰۰۰ تومان')).toBeInTheDocument();

    (global.fetch as jest.Mock).mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          payUrl:
            'https://payment.zarinpal.com/pg/StartPay/A00000000000000000000000000000000001',
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      ),
    );

    const user = userEvent.setup();
    await user.click(
      screen.getByRole('button', { name: 'ادامه به درگاه پرداخت' }),
    );

    await waitFor(() =>
      expect(assignSpy).toHaveBeenCalledWith(
        'https://payment.zarinpal.com/pg/StartPay/A00000000000000000000000000000000001',
      ),
    );
    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringContaining('/stories/story-1/order'),
      expect.objectContaining({
        method: 'POST',
        credentials: 'include',
        headers: expect.objectContaining({ 'x-csrf-protection': '1' }),
      }),
    );
    assignSpy.mockRestore();
  });

  it('redirects READY stories to /ready without mutating state', async () => {
    mockSapiGet.mockResolvedValueOnce({ ...baseStory, status: 'READY' });

    await expect(
      PayPage({
        params: Promise.resolve({ id: 'story-1' }),
        searchParams: Promise.resolve({}),
      }),
    ).rejects.toThrow('NEXT_REDIRECT:/stories/story-1/ready');
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it.each(['GENERATING', 'FAILED'] as const)(
    'redirects %s stories to /generating without mutating state',
    async (status) => {
      mockSapiGet.mockResolvedValueOnce({ ...baseStory, status });

      await expect(
        PayPage({
          params: Promise.resolve({ id: 'story-1' }),
          searchParams: Promise.resolve({}),
        }),
      ).rejects.toThrow('NEXT_REDIRECT:/stories/story-1/generating');
      expect(global.fetch).not.toHaveBeenCalled();
    },
  );

  it('redirects stories with an already-PAID order to /generating', async () => {
    mockSapiGet
      .mockResolvedValueOnce(baseStory)
      .mockResolvedValueOnce(baseProgress)
      .mockResolvedValueOnce({ ...baseOrder, status: 'PAID' });

    await expect(
      PayPage({
        params: Promise.resolve({ id: 'story-1' }),
        searchParams: Promise.resolve({}),
      }),
    ).rejects.toThrow('NEXT_REDIRECT:/stories/story-1/generating');
  });

  it('calls notFound when the story does not exist', async () => {
    mockSapiGet.mockRejectedValueOnce(new ApiError(404, 'not found'));

    await expect(
      PayPage({
        params: Promise.resolve({ id: 'missing-id' }),
        searchParams: Promise.resolve({}),
      }),
    ).rejects.toThrow('NEXT_NOT_FOUND');
  });
});
