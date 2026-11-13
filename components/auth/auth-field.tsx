import type React from 'react';
import { cn } from '@/lib/utils';

// Ô nhập 16px để Safari trên iPad/iPhone không tự phóng to khi focus.
export const AUTH_INPUT_CLASS = 'h-11 px-3.5 text-base';

export const describedBy = (id: string, error?: string) =>
  error ? `${id}-error` : undefined;

/**
 * Nhãn ở trên, ô nhập, lỗi (đỏ) ngay dưới ô; không lỗi thì hiện gợi ý (nếu có).
 * `action` nằm cùng hàng với nhãn, bên phải (vd. link "Quên mật khẩu?").
 */
export function AuthField({
  id,
  label,
  error,
  hint,
  action,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-3">
        <label
          htmlFor={id}
          className="text-[13px] leading-tight font-semibold text-ink-2"
        >
          {label}
        </label>
        {action}
      </div>
      {children}
      {error ? (
        <p
          id={`${id}-error`}
          className="text-[12.5px] leading-snug font-medium text-danger"
        >
          {error}
        </p>
      ) : (
        hint && <p className="text-[12.5px] leading-snug text-muted">{hint}</p>
      )}
    </div>
  );
}

/** Thông báo trạng thái ngắn phía trên form (vừa xác minh / đăng ký / đổi mật khẩu). */
export function AuthNotice({
  tone = 'neutral',
  children,
}: {
  tone?: 'neutral' | 'accent';
  children: React.ReactNode;
}) {
  return (
    <p
      role="status"
      className={cn(
        'mt-5 rounded-xl px-3.5 py-2.5 text-[13px] leading-normal break-words',
        tone === 'accent'
          ? 'bg-accent-soft text-accent-text'
          : 'bg-fill text-ink-2'
      )}
    >
      {children}
    </p>
  );
}

/** Tiêu đề + mô tả + (tuỳ chọn) hành động: các bước trạng thái của trang xác thực. */
export function AuthState({
  title,
  description,
  children,
}: {
  title: string;
  description: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <div className="animate-fade-in" role="status" aria-live="polite">
      <h1 className="text-2xl leading-tight font-bold tracking-[-0.02em] text-balance text-ink">
        {title}
      </h1>
      <p className="mt-1.5 text-sm leading-normal break-words text-muted">
        {description}
      </p>
      {children && <div className="mt-6">{children}</div>}
    </div>
  );
}
