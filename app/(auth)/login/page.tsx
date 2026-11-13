'use client';

import { Suspense, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Input } from '@/components/ui/input';
import { PasswordInput } from '@/components/auth/password-input';
import { Button } from '@/components/ui/button';
import { AuthDivider } from '@/components/auth/auth-divider';
import {
  GoogleSignInButton,
  isGoogleSignInEnabled,
} from '@/components/auth/google-sign-in-button';
import { LoginUserRequest } from '@/config/interface';
import { useRouter } from 'next/navigation';
import { EMAIL_RULE, PASSWORD_RULE } from '@/utils/validators';
import { toastHelpers } from '@/hooks/use-toast';
import { useGoogleAuth } from '@/hooks/use-google-auth';
import { useAppDispatch } from '@/redux/hooks';
import { loginUserAPI } from '@/redux/user/userSlice';
import { getSafeRedirectPath } from '@/lib/url';
import { cn } from '@/lib/utils';
import {
  AUTH_INPUT_CLASS,
  AuthField,
  AuthNotice,
  describedBy,
} from '@/components/auth/auth-field';

function LoginForm() {
  const { t } = useTranslation();
  const searchParams = useSearchParams();
  const registeredEmail = searchParams.get('registeredEmail');
  const verifiedEmail = searchParams.get('verifiedEmail');
  const resetEmail = searchParams.get('resetEmail');
  const redirect = searchParams.get('redirect');
  const prefilledEmail = resetEmail || verifiedEmail || registeredEmail || '';

  const dispatch = useAppDispatch();
  const router = useRouter();
  const appName = t('shell.appName');
  const googleEnabled = isGoogleSignInEnabled();
  const { signInWithGoogle, isPending: isGooglePending } = useGoogleAuth({
    redirect,
  });

  const {
    register,
    handleSubmit,
    setFocus,
    control,
    formState: { errors, isSubmitting },
  } = useForm<LoginUserRequest>({
    defaultValues: {
      email: prefilledEmail,
    },
  });

  // Email đã được điền sẵn (vừa đăng ký / xác minh) thì đưa con trỏ vào ô mật khẩu.
  useEffect(() => {
    setFocus(prefilledEmail ? 'password' : 'email');
  }, [prefilledEmail, setFocus]);

  const submitLogin = async (data: LoginUserRequest) => {
    try {
      await dispatch(loginUserAPI(data)).unwrap();

      toastHelpers.success({
        description: t('toast.success.userLoggedIn'),
      });

      router.push(getSafeRedirectPath(redirect));
    } catch (error) {}
  };

  const registerHref = redirect
    ? `/register?redirect=${encodeURIComponent(redirect)}`
    : '/register';

  // Mang email đang gõ sang trang quên mật khẩu để khỏi nhập lại.
  const typedEmail = useWatch({ control, name: 'email' })?.trim();
  const forgotHref = typedEmail
    ? `/forgot-password?email=${encodeURIComponent(typedEmail)}`
    : '/forgot-password';

  const emailError = errors.email?.message;
  const passwordError = errors.password?.message;
  const isBusy = isSubmitting || isGooglePending;

  return (
    <div className="animate-fade-in">
      <h1 className="text-2xl leading-tight font-bold tracking-[-0.02em] text-balance text-ink">
        {t('auth.login.heading', { appName })}
      </h1>
      <p className="mt-1.5 text-sm leading-normal text-muted">
        {t('auth.login.subtitle')}
      </p>

      {resetEmail && (
        <AuthNotice tone="accent">
          {t('auth.login.resetEmail', { email: resetEmail })}
        </AuthNotice>
      )}

      {verifiedEmail && (
        <AuthNotice tone="accent">
          {t('auth.login.verifiedEmail', { email: verifiedEmail })}
        </AuthNotice>
      )}

      {registeredEmail && (
        <AuthNotice>
          {t('auth.login.registeredEmail', { email: registeredEmail })}
        </AuthNotice>
      )}

      {googleEnabled && (
        <div className="mt-[26px] flex flex-col gap-4">
          <GoogleSignInButton
            intent="continue"
            onAccessToken={signInWithGoogle}
            busy={isBusy}
          />
          <AuthDivider label={t('auth.google.dividerLogin')} />
        </div>
      )}

      <form
        noValidate
        onSubmit={handleSubmit(submitLogin)}
        className={cn(
          'flex flex-col gap-4',
          googleEnabled ? 'mt-4' : 'mt-[26px]'
        )}
      >
        <AuthField
          id="login-email"
          label={t('auth.fields.email')}
          error={emailError}
        >
          <Input
            id="login-email"
            type="email"
            inputMode="email"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            placeholder={t('auth.fields.emailPlaceholder')}
            className={AUTH_INPUT_CLASS}
            error={emailError}
            notShowErrorMessage
            aria-describedby={describedBy('login-email', emailError)}
            {...register('email', {
              required: t('validation.fieldRequired'),
              pattern: {
                value: EMAIL_RULE,
                message: t('validation.email'),
              },
            })}
          />
        </AuthField>

        <AuthField
          id="login-password"
          label={t('auth.fields.password')}
          action={
            <Link
              href={forgotHref}
              className="-my-1.5 py-1.5 text-[13px] leading-tight font-semibold text-accent transition-colors duration-200 ease-soft hover:text-accent-hover"
            >
              {t('auth.login.forgotPassword')}
            </Link>
          }
          error={passwordError}
        >
          <PasswordInput
            id="login-password"
            autoComplete="current-password"
            placeholder={t('auth.login.passwordPlaceholder')}
            className={AUTH_INPUT_CLASS}
            error={passwordError}
            notShowErrorMessage
            aria-describedby={describedBy('login-password', passwordError)}
            {...register('password', {
              required: t('validation.fieldRequired'),
              pattern: {
                value: PASSWORD_RULE,
                message: t('validation.passwordRule'),
              },
            })}
          />
        </AuthField>

        <Button
          type="submit"
          size="lg"
          disabled={isBusy}
          className="mt-1.5 w-full"
        >
          {isSubmitting ? t('auth.login.submitting') : t('auth.login.submit')}
        </Button>
      </form>

      <p className="mt-6 border-t border-line pt-5 text-center text-sm text-muted">
        {t('auth.login.noAccount', { appName })}{' '}
        <Link
          href={registerHref}
          className="-my-1.5 inline-block py-1.5 font-semibold text-accent transition-colors duration-200 ease-soft hover:text-accent-hover"
        >
          {t('auth.login.createAccount')}
        </Link>
      </p>
    </div>
  );
}

/** Khung xương có hình dạng form thật, hiện khi đang đọc tham số URL. */
function LoginSkeleton() {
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

export default function LoginPage() {
  return (
    <Suspense fallback={<LoginSkeleton />}>
      <LoginForm />
    </Suspense>
  );
}
