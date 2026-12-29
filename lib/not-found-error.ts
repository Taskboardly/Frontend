/**
 * BE trả 404 cho request đặt `silentError` (xem utils/authorizeAxios). Tách riêng
 * để nơi gọi phân biệt "không tồn tại" với lỗi mạng / 5xx.
 */
export class NotFoundError extends Error {
  constructor(message?: string) {
    super(message);
    this.name = 'NotFoundError';
  }
}

export const isNotFoundError = (error: unknown): error is NotFoundError =>
  error instanceof NotFoundError;

const MAX_RETRIES = 3;

/** `retry` cho React Query: 404 thì dừng ngay, lỗi khác thử lại như mặc định. */
export const retryUnlessNotFound = (
  failureCount: number,
  error: unknown
): boolean => !isNotFoundError(error) && failureCount < MAX_RETRIES;
