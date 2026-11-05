import axios from 'axios';

/** Lỗi API đã chuẩn hoá: `errorCode` là mã BE trả trong body (BusinessException). */
export type ApiError = {
  errorCode?: string;
  message: string;
  status?: number;
};

/**
 * Rút `errorCode` + message từ lỗi axios (hoặc bất kỳ giá trị nào bị throw).
 * Interceptor của authorizeAxios reject bằng chuỗi message nên mất mã lỗi —
 * dùng hàm này với request gọi axios gốc (không qua interceptor) khi FE cần
 * rẽ nhánh theo mã.
 */
export const toApiError = (error: unknown): ApiError => {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as
      | { errorCode?: string; message?: string }
      | undefined;
    return {
      errorCode: data?.errorCode,
      message: data?.message ?? error.message,
      status: error.response?.status,
    };
  }

  if (typeof error === 'string') {
    return { message: error };
  }

  if (error instanceof Error) {
    return { message: error.message };
  }

  return { message: 'Unknown error' };
};
