'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { PasswordInput } from '@/components/auth/password-input';
import { Button, buttonVariants } from '@/components/ui/button';
import {
  AUTH_INPUT_CLASS,
  AuthField,
  AuthState,
  describedBy,
} from '@/components/auth/auth-field';
import { AuthService } from '@/lib/apis/auth';
import { cn } from '@/lib/utils';
import type { ApiError } from '@/lib/api-error';
import { toastHelpers } from '@/hooks/use-toast';
import regex from '@/constant/regex';

type ResetFormData = {
  newPassword: string;
  passwordConfirmation: string;
};

/** Mã lỗi BE khi link không dùng được nữa → hiện màn "xin link mới". */
const DEAD_LINK_ERRORS = [
  'INVALID_RESET_TOKEN',
  'RESET_TOKEN_EXPIRED',
  'USER_NOT_FOUND',
];

/**
 * Bước 2 của quên mật khẩu: mở từ link trong mail
 * (/reset-password?email=…&token=…), đặt mật khẩu mới rồi về trang đăng nhập.
 * Token dùng một lần, hết hạn sau 1 giờ.
 */
function ResetPasswordForm() {
  const { t } = useTranslation();
  const router = useRouter();
  const searchParams = useSearchParams();
  const email = searchParams.get('email');
  const token = searchParams.get('token');
  const [linkDead, setLinkDead] = useState(false);

  const {
    register,
    handleSubmit,
    setFocus,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<ResetFormData>();

  const linkComplete = Boolean(email && token);

  useEffect(() => {
    if (linkComplete) setFocus('newPassword');
  }, [linkComplete, setFocus]);

  const forgotHref = email
    ? `/forgot-password?email=${encodeURIComponent(email)}`
    : '/forgot-password';

  if (!email || !token) {
    return (
      <AuthState
        title={t('auth.reset.incompleteTitle')}
        description={t('auth.reset.incompleteDescription')}
      >
        <Link
          href={forgotHref}
          className={cn(buttonVariants({ size: 'lg' }), 'w-full')}
        >
          {t('auth.reset.requestNewLink')}
        </Link>
      </AuthState>
    );
  }

  if (linkDead) {
    return (
      <AuthState
        title={t('auth.reset.expiredTitle')}
        description={t('auth.reset.expiredDescription')}
      >
        <Link
          href={forgotHref}
          className={cn(buttonVariants({ size: 'lg' }), 'w-full')}
        >
          {t('auth.reset.requestNewLink')}
        </Link>
      </AuthState>
    );
  }

  const submit = async ({ newPassword }: ResetFormData) => {
    try {
      await AuthService.resetPassword({ email, token, newPassword });
      toastHelpers.success({ description: t('auth.reset.success') });
      router.replace(`/login?resetEmail=${encodeURIComponent(email)}`);
    } catch (error) {
      const apiError = error as ApiError;
      if (apiError.errorCode && DEAD_LINK_ERRORS.includes(apiError.errorCode)) {
        setLinkDead(true);
        return;
      }
      toastHelpers.error({
        description: apiError.message || t('auth.reset.failed'),
      });
    }
  };

  const passwordError = errors.newPassword?.message;
  const confirmationError = errors.passwordConfirmation?.message;

  return (
    <div className="animate-fade-in">
      <h1 className="text-2xl leading-tight font-bold tracking-[-0.02em] text-balance text-ink">
        {t('auth.reset.heading')}
      </h1>
      <p className="mt-1.5 text-sm leading-normal break-words text-muted">
        {t('auth.reset.subtitle', { email })}
      </p>

      <form
        noValidate
        onSubmit={handleSubmit(submit)}
        className="mt-[26px] flex flex-col gap-4"
      >
        {/* Cho trình quản lý mật khẩu biết mật khẩu mới thuộc tài khoản nào. */}
        <input
          type="email"
          name="email"
          autoComplete="username"
          value={email}
          readOnly
          hidden
        />

        <AuthField
          id="reset-password"
          label={t('auth.reset.newPassword')}
          error={passwordError}
        >
          <PasswordInput
            id="reset-password"
            autoComplete="new-password"
            placeholder={t('auth.register.passwordPlaceholder')}
            className={AUTH_INPUT_CLASS}
            error={passwordError}
            notShowErrorMessage
            aria-describedby={describedBy('reset-password', passwordError)}
            {...register('newPassword', {
              required: t('validation.fieldRequired'),
              pattern: {
                value: regex.password,
                message: t('validation.passwordRule'),
              },
            })}
          />
        </AuthField>

        <AuthField
          id="reset-password-confirmation"
          label={t('auth.fields.confirmPassword')}
          error={confirmationError}
        >
          <PasswordInput
            id="reset-password-confirmation"
            autoComplete="new-password"
            placeholder={t('auth.register.confirmPasswordPlaceholder')}
            className={AUTH_INPUT_CLASS}
            error={confirmationError}
            notShowErrorMessage
            aria-describedby={describedBy(
              'reset-password-confirmation',
              confirmationError
            )}
            {...register('passwordConfirmation', {
              required: t('validation.fieldRequired'),
              validate: value =>
                value === getValues('newPassword') ||
                t('validation.passwordConfirmation'),
            })}
          />
        </AuthField>

        <Button
          type="submit"
          size="lg"
          disabled={isSubmitting}
          className="mt-1.5 w-full"
        >
          {isSubmitting ? t('auth.reset.submitting') : t('auth.reset.submit')}
        </Button>
      </form>

      <p className="mt-6 border-t border-line pt-5 text-center text-sm text-muted">
        {t('auth.forgot.remembered')}{' '}
        <Link
          href="/login"
          className="-my-1.5 inline-block py-1.5 font-semibold text-accent transition-colors duration-200 ease-soft hover:text-accent-hover"
        >
          {t('auth.forgot.loginLink')}
        </Link>
      </p>
    </div>
  );
}

function ResetPasswordSkeleton() {
  return (
    <div aria-hidden="true">
      <div className="skel h-7 w-3/4" />
      <div className="skel mt-2.5 h-4 w-full" />
      <div className="mt-[26px] flex flex-col gap-4">
        {[0, 1].map(item => (
          <div key={item} className="flex flex-col gap-2">
            <div className="skel h-3.5 w-20" />
            <div className="skel h-11 w-full rounded-[10px]" />
          </div>
        ))}
        <div className="skel mt-1.5 h-11 w-full rounded-xl" />
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<ResetPasswordSkeleton />}>
      <ResetPasswordForm />
    </Suspense>
  );
}
