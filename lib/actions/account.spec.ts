import { ApiError } from '@/lib/api';

const mockRevalidatePath = jest.fn();
const mockDeleteCookie = jest.fn();
const mockHeadersGet = jest.fn<string | null, [string]>();
const mockVerifySession = jest.fn();
const mockServerCookieHeader = jest.fn();
const mockServerClientIp = jest.fn();
const mockRequest = jest.fn();

jest.mock('next/cache', () => ({
  revalidatePath: (...args: unknown[]) => mockRevalidatePath(...args),
}));

jest.mock('next/headers', () => ({
  cookies: jest.fn(async () => ({
    delete: mockDeleteCookie,
  })),
  headers: jest.fn(async () => ({
    get: (name: string) => mockHeadersGet(name),
  })),
}));

jest.mock('@/lib/dal', () => ({
  verifySession: (...args: unknown[]) => mockVerifySession(...args),
  serverCookieHeader: (...args: unknown[]) => mockServerCookieHeader(...args),
  serverClientIp: (...args: unknown[]) => mockServerClientIp(...args),
}));

jest.mock('@/lib/api', () => {
  const actual = jest.requireActual<typeof import('@/lib/api')>('@/lib/api');
  return {
    ...actual,
    request: (...args: unknown[]) => mockRequest(...args),
  };
});

import { revokeOtherSessions } from './account';

describe('revokeOtherSessions Server Action (SEC-2026-017)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockVerifySession.mockResolvedValue({ id: 'user-1', roles: ['User'] });
    mockServerCookieHeader.mockResolvedValue('sid=live-token');
    mockServerClientIp.mockResolvedValue('203.0.113.10');
    mockHeadersGet.mockReturnValue(null);
  });

  it('calls POST /auth/logout-all, deletes sid and role cookies on Next.js response, and skips stale settings revalidation', async () => {
    mockRequest.mockResolvedValueOnce(undefined);
    mockHeadersGet.mockImplementation((name) =>
      name.toLowerCase() === 'x-forwarded-proto' ? 'https' : null,
    );

    const result = await revokeOtherSessions();

    expect(result).toEqual({
      tone: 'success',
      text: 'از همهٔ دستگاه‌ها خارج شدید.',
    });
    expect(mockVerifySession).toHaveBeenCalledTimes(1);
    expect(mockRequest).toHaveBeenCalledWith('/auth/logout-all', {
      method: 'POST',
      body: undefined,
      cookie: 'sid=live-token',
      clientIp: '203.0.113.10',
    });
    expect(mockDeleteCookie).toHaveBeenCalledWith({
      name: 'sid',
      path: '/',
      httpOnly: true,
      sameSite: 'lax',
      secure: true,
    });
    expect(mockDeleteCookie).toHaveBeenCalledWith({
      name: 'role',
      path: '/',
      httpOnly: false,
      sameSite: 'lax',
      secure: true,
    });
    expect(mockRevalidatePath).not.toHaveBeenCalled();
  });

  it('omits Secure flag when clearing cookies over plain HTTP dev/local requests', async () => {
    mockRequest.mockResolvedValueOnce(undefined);
    mockHeadersGet.mockReturnValue('http');

    await revokeOtherSessions();

    expect(mockDeleteCookie).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'sid', secure: false, httpOnly: true }),
    );
    expect(mockDeleteCookie).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'role', secure: false, httpOnly: false }),
    );
  });

  it('leaves cookies untouched and returns an error when POST /auth/logout-all fails', async () => {
    mockRequest.mockRejectedValueOnce(new ApiError(503, 'سرویس در دسترس نیست'));

    const result = await revokeOtherSessions();

    expect(result).toEqual({
      tone: 'error',
      text: 'سرویس در دسترس نیست',
    });
    expect(mockDeleteCookie).not.toHaveBeenCalled();
    expect(mockRevalidatePath).not.toHaveBeenCalled();
  });
});
