import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AxiosError } from 'axios';

vi.mock('@/hooks/use-toast', () => ({
  toastHelpers: { error: vi.fn(), success: vi.fn(), info: vi.fn() },
}));

type Rejected = (error: AxiosError) => Promise<never>;

const API = 'http://localhost:8017/api';

const makeError = (
  status: number,
  errorCode: string | undefined,
  url: string
): AxiosError =>
  ({
    message: `Request failed with status code ${status}`,
    response: {
      status,
      data: { statusCode: status, message: `msg ${errorCode}`, errorCode },
    },
    config: { url },
  }) as unknown as AxiosError;

/**
 * Tải lại module mỗi test để reset cờ "đã redirect" và lấy handler lỗi của
 * interceptor response (axios giữ trong `handlers`). `window` được stub vì
 * vitest chạy môi trường node.
 */
async function loadInterceptor(pathname: string) {
  const replace = vi.fn();
  vi.stubGlobal('window', { location: { pathname, replace } });
  vi.resetModules();

  const mod = await import('@/utils/authorizeAxios');
  const { toastHelpers } = await import('@/hooks/use-toast');
  const { handlers } = mod.default.interceptors.response as unknown as {
    handlers: Array<{ rejected: Rejected }>;
  };

  return {
    rejected: handlers[0].rejected,
    replace,
    toastError: toastHelpers.error as unknown as ReturnType<typeof vi.fn>,
  };
}

describe('authorizeAxios response interceptor – 404 với silentError', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  const silent = (error: AxiosError) => {
    Object.assign(error.config!, { silentError: true });
    return error;
  };
  const url = `${API}/v1/cards/by-code/TBL-53`;

  it('404 → reject NotFoundError, không toast, không thử lại', async () => {
    const { rejected, toastError } = await loadInterceptor(
      '/project/3/issues/TBL-53'
    );
    const { isNotFoundError, retryUnlessNotFound } =
      await import('@/lib/not-found-error');

    const error = await rejected(
      silent(makeError(404, 'CARD_NOT_FOUND', url))
    ).catch((e: unknown) => e);

    expect(isNotFoundError(error)).toBe(true);
    expect(retryUnlessNotFound(0, error)).toBe(false);
    expect(toastError).not.toHaveBeenCalled();
  });

  it('500 → không phải NotFoundError, thử lại tối đa 3 lần', async () => {
    const { rejected, toastError } = await loadInterceptor(
      '/project/3/issues/TBL-53'
    );
    const { isNotFoundError, retryUnlessNotFound } =
      await import('@/lib/not-found-error');

    const error = await rejected(silent(makeError(500, 'X', url))).catch(
      (e: unknown) => e
    );

    expect(isNotFoundError(error)).toBe(false);
    expect(retryUnlessNotFound(2, error)).toBe(true);
    expect(retryUnlessNotFound(3, error)).toBe(false);
    expect(toastError).not.toHaveBeenCalled();
  });

  it('404 không đặt silentError → vẫn toast và reject chuỗi như cũ', async () => {
    const { rejected, toastError } = await loadInterceptor('/project/3/board');

    await expect(rejected(makeError(404, 'CARD_NOT_FOUND', url))).rejects.toBe(
      'msg CARD_NOT_FOUND'
    );
    expect(toastError).toHaveBeenCalledTimes(1);
  });
});

describe('authorizeAxios response interceptor – mất quyền board (403)', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    // mock toast dùng chung qua các lần resetModules → xoá số lần gọi giữa các test
    vi.clearAllMocks();
  });

  it('403 NOT_BOARD_MEMBER cho board đang mở → chuyển sang /403, không toast', async () => {
    const { rejected, replace, toastError } =
      await loadInterceptor('/project/5/board');

    await expect(
      rejected(makeError(403, 'NOT_BOARD_MEMBER', `${API}/v1/boards/5/columns`))
    ).rejects.toBe('msg NOT_BOARD_MEMBER');

    expect(replace).toHaveBeenCalledTimes(1);
    expect(replace).toHaveBeenCalledWith('/403');
    expect(toastError).not.toHaveBeenCalled();
  });

  it('nhiều request cùng 403 → chỉ chuyển trang một lần', async () => {
    const { rejected, replace } = await loadInterceptor('/project/5/settings');

    const urls = [
      `${API}/v1/boards/5`,
      `${API}/v1/boards/5/usersBoard`,
      `${API}/v1/boards/5/usersBoard`,
      `${API}/v1/boards/5/cards`,
    ];
    await Promise.allSettled(
      urls.map(url => rejected(makeError(403, 'NOT_BOARD_MEMBER', url)))
    );

    expect(replace).toHaveBeenCalledTimes(1);
  });

  it('API theo card (không có boardId trên URL) vẫn tính là board đang mở', async () => {
    const { rejected, replace } = await loadInterceptor('/project/5/issues/30');

    await rejected(
      makeError(403, 'NOT_BOARD_MEMBER', `${API}/v1/cards/30`)
    ).catch(() => undefined);

    expect(replace).toHaveBeenCalledWith('/403');
  });

  it('403 NOT_BOARD_MEMBER của board KHÁC board đang mở → giữ trang, chỉ toast', async () => {
    const { rejected, replace, toastError } =
      await loadInterceptor('/project/5/board');

    await rejected(
      makeError(403, 'NOT_BOARD_MEMBER', `${API}/v1/boards/7/cards`)
    ).catch(() => undefined);

    expect(replace).not.toHaveBeenCalled();
    expect(toastError).toHaveBeenCalledTimes(1);
  });

  it('403 thiếu quyền theo role (INSUFFICIENT_BOARD_PERMISSION) → giữ trang, chỉ toast', async () => {
    const { rejected, replace, toastError } = await loadInterceptor(
      '/project/5/settings'
    );

    await rejected(
      makeError(
        403,
        'INSUFFICIENT_BOARD_PERMISSION',
        `${API}/v1/boards/5/members/9`
      )
    ).catch(() => undefined);

    expect(replace).not.toHaveBeenCalled();
    expect(toastError).toHaveBeenCalledWith({
      description: 'msg INSUFFICIENT_BOARD_PERMISSION',
    });
  });

  it('ngoài trang board (/dashboard) → không chuyển trang', async () => {
    const { rejected, replace, toastError } =
      await loadInterceptor('/dashboard');

    await rejected(
      makeError(403, 'NOT_BOARD_MEMBER', `${API}/v1/boards/5/cards`)
    ).catch(() => undefined);

    expect(replace).not.toHaveBeenCalled();
    expect(toastError).toHaveBeenCalledTimes(1);
  });
});
