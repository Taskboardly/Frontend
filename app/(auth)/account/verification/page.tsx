'use client';

import {
  useState,
  useEffect,
  useRef,
  useCallback,
  Suspense,
  type FormEvent,
} from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import { toastHelpers } from '@/hooks/use-toast';
import { Button, buttonVariants } from '@/components/ui/button';
import { PasswordInput } from '@/components/auth/password-input';
import { useAppDispatch } from '@/redux/hooks';
import { verifyAccountAPI } from '@/redux/user/userSlice';
import type { ApiError } from '@/lib/api-error';
import type { VerifyUserRequest } from '@/config/interface';

/**
 * - verifying: vừa mở link, đang gọi BE.
 * - password: link mở ở trình duyệt khác nơi đăng ký → BE bắt nhập mật khẩu đã
 *   đặt lúc đăng ký trước khi kích hoạt (chặn kẻ đăng ký trước email người khác).
 * - expired: link quá 24h.
 * - verified: đã có phiên, đang chuyển vào dashboard.
 */
type Step = 'verifying' | 'password' | 'expired' | 'verified';

/** Trạng thái trước, rồi điều gì xảy ra tiếp theo — cùng kiểu thẻ với đăng nhập. */
function VerifyState({
  spinner,
  title,
  description,
  action,
}: {
  spinner?: boolean;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="animate-fade-in" role="status" aria-live="polite">
      {spinner && (
        <span
          aria-hidden="true"
          className="mb-5 block size-8 animate-spin rounded-full border-[2.5px] border-line border-t-accent"
        />
      )}
      <h1 className="text-2xl leading-tight font-bold tracking-[-0.02em] text-balance text-ink">
        {title}
      </h1>
      <p className="mt-1.5 text-sm leading-normal text-muted">{description}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

function VerifyContent() {
  const { t } = useTranslation();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const searchParams = useSearchParams();
  const email = searchParams.get('email');
  const token = searchParams.get('token');

  const [step, setStep] = useState<Step>('verifying');
  const [password, setPassword] = useState('');
  const [passwordError, setPasswordError] = useState<string>();
  const [submitting, setSubmitting] = useState(false);
  // Token xác minh dùng một lần: chốt để effect (StrictMode chạy 2 lần ở dev)
  // không bắn 2 request song song, lần sau sẽ bị BE từ chối.
  const requested = useRef(false);

  // Xác minh xong là BE đã cấp phiên (cookie + access token, user vào Redux),
  // nên vào thẳng dashboard thay vì bắt đăng nhập lại.
  const verify = useCallback(
    async (payload: VerifyUserRequest) => {
      await dispatch(verifyAccountAPI(payload)).unwrap();
      setStep('verified');
      toastHelpers.success({ description: t('toast.success.userVerified') });
      router.replace('/dashboard');
    },
    [dispatch, router, t]
  );

  useEffect(() => {
    if (!email || !token || requested.current) return;
    requested.current = true;

    verify({ email, token }).catch((error: ApiError) => {
      if (error.errorCode === 'VERIFICATION_PASSWORD_REQUIRED') {
        setStep('password');
        return;
      }
      if (error.errorCode === 'VERIFICATION_TOKEN_EXPIRED') {
        setStep('expired');
        return;
      }
      toastHelpers.error({
        description: t('toast.error.userVerificationFailed'),
      });
      router.push('/404');
    });
  }, [email, token, verify, router, t]);

  const handlePasswordSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!email || !token || !password || submitting) return;

    setSubmitting(true);
    setPasswordError(undefined);
    try {
      await verify({ email, token, password });
    } catch (error) {
      const apiError = error as ApiError;
      if (apiError.errorCode === 'INVALID_CREDENTIALS') {
        setPasswordError(t('auth.verification.passwordWrong'));
      } else if (apiError.errorCode === 'VERIFICATION_TOKEN_EXPIRED') {
        setStep('expired');
      } else {
        toastHelpers.error({
          description:
            apiError.message || t('toast.error.userVerificationFailed'),
        });
      }
    } finally {
      setSubmitting(false);
    }
  };

  // Link thiếu email/token: nói rõ thay vì quay vô tận.
  if (!email || !token) {
    return (
      <VerifyState
        title={t('auth.verification.incompleteTitle')}
        description={t('auth.verification.incompleteDescription')}
        action={
          <Link
            href="/login"
            className={buttonVariants({ variant: 'outline', size: 'lg' })}
          >
            {t('auth.verification.goToLogin')}
          </Link>
        }
      />
    );
  }

  if (step === 'password') {
    return (
      <VerifyState
        title={t('auth.verification.passwordTitle')}
        description={t('auth.verification.passwordDescription', { email })}
        action={
          <form
            onSubmit={handlePasswordSubmit}
            className="flex flex-col gap-4"
            noValidate
          >
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="verify-password"
                className="text-[13px] leading-tight font-semibold text-ink-2"
              >
                {t('auth.verification.passwordLabel')}
              </label>
              <PasswordInput
                id="verify-password"
                autoComplete="current-password"
                autoFocus
                value={password}
                onChange={event => setPassword(event.target.value)}
                error={passwordError}
                notShowErrorMessage
                aria-describedby={
                  passwordError ? 'verify-password-error' : undefined
                }
              />
              {passwordError && (
                <p
                  id="verify-password-error"
                  className="text-[12.5px] leading-snug font-medium text-danger"
                >
                  {passwordError}
                </p>
              )}
            </div>
            <Button
              type="submit"
              size="lg"
              disabled={submitting || !password}
              className="w-full"
            >
              {t('auth.verification.passwordSubmit')}
            </Button>
          </form>
        }
      />
    );
  }

  if (step === 'expired') {
    return (
      <VerifyState
        title={t('auth.verification.expiredTitle')}
        description={t('auth.verification.expiredDescription')}
        action={
          <Link
            href="/register"
            className={buttonVariants({ variant: 'outline', size: 'lg' })}
          >
            {t('auth.verification.goToRegister')}
          </Link>
        }
      />
    );
  }

  if (step === 'verified') {
    return (
      <VerifyState
        spinner
        title={t('auth.verification.doneTitle')}
        description={t('auth.verification.doneDescription')}
      />
    );
  }

  return (
    <VerifyState
      spinner
      title={t('auth.verification.loading')}
      description={t('auth.verification.loadingDescription', { email })}
    />
  );
}

function VerifySkeleton() {
  return (
    <div aria-hidden="true">
      <div className="skel mb-5 size-8 rounded-full" />
      <div className="skel h-7 w-3/4" />
      <div className="skel mt-2.5 h-4 w-full" />
    </div>
  );
}

export default function VerifyPage() {
  return (
    <Suspense fallback={<VerifySkeleton />}>
      <VerifyContent />
    </Suspense>
  );
}
