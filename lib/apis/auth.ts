import axios from 'axios';
import { sendPost, sendDelete, sendGet } from '@/utils/authorizeAxios';
import { API_ROOT } from '@/utils/constants';
import { clearAccessToken, setAccessToken } from '@/lib/auth-token';
import { GoogleAuthStatus } from '@/config/enum';
import { toApiError } from '@/lib/api-error';
import {
  ForgotPasswordRequest,
  GoogleLoginRequest,
  GoogleLoginResponse,
  LoginUserRequest,
  LoginUserResponse,
  RefreshTokenResponse,
  ResetPasswordRequest,
  VerifyUserRequest,
} from '@/config/interface';

// Mọi nơi nhận access token từ BE đều đi qua đây để lưu vào bộ nhớ (lib/auth-token);
// Redux/persist không bao giờ giữ token.
export const AuthService = {
  registerUser: async ({ user }: { user: Record<string, unknown> }) => {
    return await sendPost(`${API_ROOT}/v1/auth/register`, user);
  },

  /**
   * Kích hoạt tài khoản; BE cấp phiên luôn (cookie + access token) như login.
   * Gọi axios gốc (không qua interceptor của authorizeAxios): interceptor toast
   * mọi lỗi và reject bằng chuỗi message, trong khi trang xác minh cần
   * `errorCode` để hỏi mật khẩu (VERIFICATION_PASSWORD_REQUIRED) hoặc báo link
   * hết hạn thay vì toast rồi đẩy sang 404. Cookie verifySession/refreshToken
   * vẫn đi kèm nhờ withCredentials.
   */
  verifyUser: async ({
    user,
  }: {
    user: VerifyUserRequest;
  }): Promise<LoginUserResponse> => {
    const response = await axios.post<
      LoginUserResponse | { item: LoginUserResponse }
    >(`${API_ROOT}/v1/auth/verify-account`, user, { withCredentials: true });
    // ResponseInterceptor của BE bọc object đơn thành { item }.
    const result = 'item' in response.data ? response.data.item : response.data;
    setAccessToken(result.accessToken);
    return result;
  },

  loginUser: async (user: LoginUserRequest): Promise<LoginUserResponse> => {
    const result: LoginUserResponse = await sendPost(
      `${API_ROOT}/v1/auth/login`,
      user
    );
    setAccessToken(result.accessToken);
    return result;
  },

  /** Đăng nhập / đăng ký bằng Google; BE tự gửi mail xác minh với tài khoản mới. */
  loginWithGoogle: async (
    data: GoogleLoginRequest
  ): Promise<GoogleLoginResponse> => {
    const result: GoogleLoginResponse = await sendPost(
      `${API_ROOT}/v1/auth/google`,
      data
    );
    if (result.status === GoogleAuthStatus.AUTHENTICATED) {
      setAccessToken(result.accessToken);
    }
    return result;
  },

  /**
   * Gửi email đặt lại mật khẩu. BE luôn trả cùng một câu (kể cả email không tồn
   * tại) để không lộ tài khoản nào có trong hệ thống.
   */
  forgotPassword: async (data: ForgotPasswordRequest): Promise<void> => {
    await sendPost(`${API_ROOT}/v1/auth/forgot-password`, data);
  },

  /**
   * Đặt mật khẩu mới bằng token trong email. Gọi axios gốc như verifyUser để
   * trang giữ được `errorCode` (INVALID_RESET_TOKEN / RESET_TOKEN_EXPIRED) và
   * hiện màn "link hết hạn" thay vì chỉ toast.
   */
  resetPassword: async (data: ResetPasswordRequest): Promise<void> => {
    try {
      await axios.post(`${API_ROOT}/v1/auth/reset-password`, data);
    } catch (error) {
      throw toApiError(error);
    }
  },

  logout: async (): Promise<void> => {
    try {
      await sendDelete(`${API_ROOT}/v1/auth/logout`);
    } finally {
      clearAccessToken();
    }
  },

  refreshToken: async (): Promise<RefreshTokenResponse> => {
    const result: RefreshTokenResponse = await sendGet(
      `${API_ROOT}/v1/auth/refresh_token`
    );
    setAccessToken(result.accessToken);
    return result;
  },

  /**
   * User hiện tại theo Bearer. AuthGuard dùng để khôi phục Redux khi còn cookie
   * refresh nhưng store trống (localStorage bị xoá, tab mới sau khi dọn site data).
   */
  me: async (): Promise<
    Omit<LoginUserResponse, 'accessToken' | 'refreshToken'>
  > => {
    return await sendGet(`${API_ROOT}/v1/auth/me`);
  },
};
