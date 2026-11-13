'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Input } from '@/components/ui/input';
import { Button, buttonVariants } from '@/components/ui/button';
import {
  AUTH_INPUT_CLASS,
  AuthField,
  AuthState,
  describedBy,
} from '@/components/auth/auth-field';
import type { ForgotPasswordRequest } from '@/config/interface';
import { AuthService } from '@/lib/apis/auth';
import { cn } from '@/lib/utils';
import { EMAIL_RULE } from '@/utils/validators';

/**
 * Bước 1 của quên mật khẩu: nhập email → BE gửi link /reset-password (1 giờ).
 * BE trả cùng một câu dù email có tồn tại hay không, nên màn "đã gửi" cũng
 * nói "nếu có tài khoản" để không lộ ai đã đăng ký.
 */
function ForgotPasswordForm() {
  const { t } = useTranslation();
  const searchParams = useSearchParams();
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [resending, setResending] = useState(false);

  const {
    register,
    handleSubmit,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordRequest>({
    defaultValues: { email: searchParams.get('email') ?? '' },
  });

  useEffect(() => {
    setFocus('email');
  }, [setFocus]);

  const send = async ({ email }: ForgotPasswordRequest) => {
    const normalized = email.trim();
    try {
      await AuthService.forgotPassword({ email: normalized });
      setSentTo(normalized);
    } catch {
      // Interceptor đã toast lỗi (vd. gửi quá nhiều lần).
    }
  };

  const resend = async () => {
    if (!sentTo || resending) return;
    setResending(true);
    await send({ email: sentTo });
    setResending(false);
  };

  if (sentTo) {
    return (
      <AuthState
        title={t('auth.forgot.sentTitle')}
        description={t('auth.forgot.sentDescription', { email: sentTo })}
      >
        <div className="flex flex-col gap-3">
          <Link
            href="/login"
            className={cn(buttonVariants({ size: 'lg' }), 'w-full')}
          >
            {t('auth.forgot.backToLogin')}
          </Link>
          <Button
            type="button"
            variant="outline"
            size="lg"
            className="w-full"
            disabled={resending}
            onClick={resend}
          >
            {resending ? t('auth.forgot.submitting') : t('auth.forgot.resend')}
          </Button>
        </div>
      </AuthState>
    );
  }

  const emailError = errors.email?.message;

  return (
    <div className="animate-fade-in">
      <h1 className="text-2xl leading-tight font-bold tracking-[-0.02em] text-balance text-ink">
        {t('auth.forgot.heading')}
      </h1>
      <p className="mt-1.5 text-sm leading-normal text-muted">
        {t('auth.forgot.subtitle')}
      </p>

      <form
        noValidate
        onSubmit={handleSubmit(send)}
        className="mt-[26px] flex flex-col gap-4"
      >
        <AuthField
          id="forgot-email"
          label={t('auth.fields.email')}
          error={emailError}
        >
          <Input
            id="forgot-email"
            type="email"
            inputMode="email"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            placeholder={t('auth.fields.emailPlaceholder')}
            className={AUTH_INPUT_CLASS}
            error={emailError}
            notShowErrorMessage
            aria-describedby={describedBy('forgot-email', emailError)}
            {...register('email', {
              required: t('validation.fieldRequired'),
              pattern: { value: EMAIL_RULE, message: t('validation.email') },
            })}
          />
        </AuthField>

        <Button
          type="submit"
          size="lg"
          disabled={isSubmitting}
          className="mt-1.5 w-full"
        >
          {isSubmitting ? t('auth.forgot.submitting') : t('auth.forgot.submit')}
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

function ForgotPasswordSkeleton() {
  return (
    <div aria-hidden="true">
      <div className="skel h-7 w-3/4" />
      <div className="skel mt-2.5 h-4 w-full" />
      <div className="mt-[26px] flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <div className="skel h-3.5 w-20" />
          <div className="skel h-11 w-full rounded-[10px]" />
        </div>
        <div className="skel mt-1.5 h-11 w-full rounded-xl" />
      </div>
    </div>
  );
}

export default function ForgotPasswordPage() {
  return (
    <Suspense fallback={<ForgotPasswordSkeleton />}>
      <ForgotPasswordForm />
    </Suspense>
  );
}
