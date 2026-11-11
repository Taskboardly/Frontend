/**
 * Google Identity Services (GIS), script https://accounts.google.com/gsi/client.
 * Dùng mô hình token (`google.accounts.oauth2.initTokenClient`): nút do app tự vẽ,
 * bấm vào mở popup chọn tài khoản của Google rồi trả về access token để gửi BE.
 * Không dùng `renderButton` vì nút đó tự cá nhân hoá thành "Tiếp tục với tên
 * người dùng" theo phiên Google của trình duyệt, kể cả sau khi đã đăng xuất app.
 * Khai báo kiểu tối thiểu ở đây thay vì cài @types/google.accounts.
 */

export interface GoogleTokenResponse {
  /** Access token – gửi lên POST /auth/google. */
  access_token?: string;
  expires_in?: number;
  scope?: string;
  /** Có khi người dùng từ chối cấp quyền hoặc Google báo lỗi. */
  error?: string;
  error_description?: string;
}

export interface GoogleTokenClientError {
  /** `popup_closed` khi người dùng đóng popup, `popup_failed_to_open` khi bị chặn. */
  type: 'popup_closed' | 'popup_failed_to_open' | 'unknown';
  message?: string;
}

export interface GoogleTokenClientConfig {
  client_id: string;
  scope: string;
  /** `select_account` luôn hiện màn chọn tài khoản, không tự lấy tài khoản cũ. */
  prompt?: '' | 'none' | 'consent' | 'select_account';
  callback: (response: GoogleTokenResponse) => void;
  error_callback?: (error: GoogleTokenClientError) => void;
}

export interface GoogleTokenClient {
  requestAccessToken: (
    overrides?: Partial<Pick<GoogleTokenClientConfig, 'prompt'>>
  ) => void;
}

export interface GoogleAccountsOauth2 {
  initTokenClient: (config: GoogleTokenClientConfig) => GoogleTokenClient;
}

declare global {
  interface Window {
    google?: { accounts?: { oauth2?: GoogleAccountsOauth2 } };
  }
}

export const GSI_SCRIPT_SRC = 'https://accounts.google.com/gsi/client';

/** Đủ để BE lấy sub, email (kèm email_verified), tên và ảnh đại diện. */
export const GOOGLE_SIGN_IN_SCOPE = 'openid email profile';

let loader: Promise<GoogleAccountsOauth2> | null = null;

const readGsi = (): GoogleAccountsOauth2 | undefined =>
  window.google?.accounts?.oauth2;

/**
 * Tải script GIS đúng một lần (dùng chung cho mọi nút trên trang). Tải lỗi thì
 * bỏ promise đã cache để lần gọi sau thử lại.
 */
export function loadGoogleIdentity(): Promise<GoogleAccountsOauth2> {
  if (typeof window === 'undefined') {
    return Promise.reject(
      new Error('Google Identity Services chỉ chạy trên trình duyệt')
    );
  }

  const ready = readGsi();
  if (ready) return Promise.resolve(ready);

  if (!loader) {
    loader = new Promise<GoogleAccountsOauth2>((resolve, reject) => {
      let script = document.querySelector<HTMLScriptElement>(
        `script[src="${GSI_SCRIPT_SRC}"]`
      );

      const fail = (message: string) => {
        // Gỡ thẻ script hỏng để lần gọi sau tạo thẻ mới; nếu giữ lại,
        // querySelector sẽ gắn listener lên script đã chết và promise treo mãi.
        script?.remove();
        loader = null;
        reject(new Error(message));
      };
      const settle = () => {
        const gsi = readGsi();
        if (gsi) resolve(gsi);
        else fail('Google Identity Services không khởi tạo được');
      };

      if (!script) {
        script = document.createElement('script');
        script.src = GSI_SCRIPT_SRC;
        script.async = true;
        script.defer = true;
        document.head.appendChild(script);
      }

      script.addEventListener('load', settle, { once: true });
      script.addEventListener(
        'error',
        () => fail('Không tải được Google Identity Services'),
        { once: true }
      );
    });
  }

  return loader;
}
