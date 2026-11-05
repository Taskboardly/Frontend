'use client';

import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import { AppLogo } from '@/components/layout/sidebar-item';
import { buttonVariants } from '@/components/ui/button';
import '@/i18n';

/*
 * Khung chung cho các trang lỗi toàn màn (404, 403). Nằm ngoài khung app nên
 * tự căn giữa trên nền xám: bên trái chữ, bên phải hình minh hoạ vẽ bằng nét.
 * Nét vẽ "vẽ vào" một lần (stroke-dashoffset), không lặp; mọi màu đều là
 * token nên tự theo sáng/tối. Scene dùng class `er-draw` / `er-fade` và
 * `drawDelay()` để so le thời điểm vẽ từng nét.
 */
const DRAW_CSS = `
  .er-draw { stroke-dasharray: 1; stroke-dashoffset: 0; animation: er-draw 1.1s cubic-bezier(.2,.8,.2,1) both; }
  .er-fade { animation: er-fade .5s cubic-bezier(.2,.8,.2,1) both; }
  @keyframes er-draw { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
  @keyframes er-fade { from { opacity: 0; } }
`;

/** Trễ animation (giây) cho từng nét trong scene. */
export const drawDelay = (s: number) => ({ animationDelay: `${s}s` });

interface ErrorPageProps {
  /** Dòng nhỏ phía trên tiêu đề, VD "404 · Không tìm thấy trang". */
  kicker: string;
  heading: string;
  description: string;
  /** Nút hành động duy nhất, thường là về danh sách dự án. */
  action: { href: string; label: string };
  /** Hình minh hoạ (SVG) bên phải. */
  scene: React.ReactNode;
}

export function ErrorPage({
  kicker,
  heading,
  description,
  action,
  scene,
}: ErrorPageProps) {
  const { t } = useTranslation();

  return (
    <div className="grid min-h-dvh place-items-center bg-bg px-4 py-10 text-ink md:px-6">
      <style dangerouslySetInnerHTML={{ __html: DRAW_CSS }} />

      <div className="animate-pop grid w-[min(920px,100%)] overflow-hidden rounded-sheet border border-line bg-card shadow-card md:grid-cols-2">
        {/* chữ */}
        <div className="flex min-w-0 flex-col px-7 pt-8 pb-7 md:px-11 md:pt-10 md:pb-8">
          <div className="mb-9 flex items-center gap-2.5 md:mb-11">
            <AppLogo size={32} />
            <span className="text-base font-bold tracking-[-0.01em] text-ink">
              {t('shell.appName')}
            </span>
          </div>

          <div className="mb-2.5 text-[13px] font-semibold text-muted">
            {kicker}
          </div>

          <h1 className="mb-3.5 text-[28px] leading-[1.15] font-bold tracking-[-0.02em] text-balance text-ink md:text-[30px]">
            {heading}
          </h1>

          <p className="mb-7 max-w-[34ch] text-[15px] leading-relaxed text-muted">
            {description}
          </p>

          <div className="flex flex-wrap gap-2">
            <Link
              href={action.href}
              className={buttonVariants({ variant: 'primary', size: 'md' })}
            >
              {action.label}
            </Link>
          </div>
        </div>

        {/* hình: nền hơi xám hơn thẻ, hairline ngăn với phần chữ */}
        <div className="grid min-h-[280px] place-items-center border-t border-line bg-fill/60 p-6 md:min-h-[360px] md:border-t-0 md:border-l md:p-8">
          {scene}
        </div>
      </div>
    </div>
  );
}
