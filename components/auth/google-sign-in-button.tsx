'use client';

import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import config from '@/config';
import { Button } from '@/components/ui/button';
import {
  GOOGLE_SIGN_IN_SCOPE,
  loadGoogleIdentity,
  type GoogleTokenClient,
} from '@/lib/google-identity';

type Status = 'loading' | 'ready' | 'error';

interface GoogleSignInButtonProps {
  /** `continue`: "Tiếp tục với Google" (đăng nhập) · `signup`: "Đăng ký bằng Google". */
  intent: 'continue' | 'signup';
  /** Nhận Google access token sau khi người dùng chọn tài khoản trong popup. */
  onAccessToken: (accessToken: string) => void | Promise<void>;
  /** Đang gọi API: khoá nút. */
  busy?: boolean;
}

/** Ẩn toàn bộ phần Google khi FE chưa cấu hình NEXT_PUBLIC_GOOGLE_CLIENT_ID. */
export const isGoogleSignInEnabled = (): boolean =>
  Boolean(config.googleClientId?.trim());

/** Logo "G" nhiều màu theo hướng dẫn thương hiệu của Google. */
function GoogleLogo() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  );
}

/**
 * Nút Google do app tự vẽ (không dùng nút GIS `renderButton`, vì nút đó tự hiện
 * "Tiếp tục với <tên>" theo phiên Google của trình duyệt kể cả khi đã đăng xuất).
 * Script GIS được tải sẵn khi mount để lúc bấm gọi `requestAccessToken` ngay trong
 * thao tác của người dùng, không bị trình duyệt chặn popup.
 */
export function GoogleSignInButton({
  intent,
  onAccessToken,
  busy = false,
}: GoogleSignInButtonProps) {
  const { t } = useTranslation();
  const clientId = config.googleClientId?.trim() ?? '';
  const tokenClientRef = useRef<GoogleTokenClient | null>(null);
  const onAccessTokenRef = useRef(onAccessToken);
  const [status, setStatus] = useState<Status>('loading');
  const [awaitingGoogle, setAwaitingGoogle] = useState(false);

  // Callback của GIS được đăng ký một lần; luôn gọi phiên bản mới nhất.
  useEffect(() => {
    onAccessTokenRef.current = onAccessToken;
  }, [onAccessToken]);

  useEffect(() => {
    if (!clientId) return;
    let cancelled = false;

    loadGoogleIdentity()
      .then(oauth2 => {
        if (cancelled) return;

        tokenClientRef.current = oauth2.initTokenClient({
          client_id: clientId,
          scope: GOOGLE_SIGN_IN_SCOPE,
          prompt: 'select_account',
          callback: response => {
            setAwaitingGoogle(false);
            // Người dùng từ chối quyền hoặc Google báo lỗi: không có token, im lặng.
            if (response.error || !response.access_token) return;
            void onAccessTokenRef.current(response.access_token);
          },
          error_callback: () => {
            // Đóng popup hoặc popup bị chặn: trả nút về trạng thái bấm được.
            setAwaitingGoogle(false);
          },
        });
        setStatus('ready');
      })
      .catch(() => {
        if (!cancelled) setStatus('error');
      });

    return () => {
      cancelled = true;
    };
  }, [clientId]);

  if (!clientId) return null;

  const handleClick = () => {
    const tokenClient = tokenClientRef.current;
    if (!tokenClient) return;
    setAwaitingGoogle(true);
    tokenClient.requestAccessToken();
  };

  const disabled = status !== 'ready' || busy || awaitingGoogle;

  return (
    <div className="flex flex-col gap-1.5">
      <Button
        type="button"
        variant="outline"
        size="lg"
        className="w-full"
        disabled={disabled}
        aria-busy={busy || awaitingGoogle || status === 'loading'}
        onClick={handleClick}
      >
        <GoogleLogo />
        {intent === 'signup'
          ? t('auth.google.signUpButton')
          : t('auth.google.continueButton')}
      </Button>
      {status === 'error' && (
        <p
          role="alert"
          className="text-[12.5px] leading-snug font-medium text-danger"
        >
          {t('auth.google.loadError')}
        </p>
      )}
    </div>
  );
}
