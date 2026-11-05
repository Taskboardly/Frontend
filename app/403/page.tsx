'use client';

import { useTranslation } from 'react-i18next';
import { ErrorPage, drawDelay } from '@/components/error-page';

/*
 * Hình minh hoạ: vẫn là cái board quen thuộc (ba cột, các thẻ) nhưng có một
 * ổ khoá đè lên giữa — user vẫn nhìn thấy board nhưng không vào được nữa.
 * Khung trang + animation nét vẽ ở components/error-page.
 */
const LANES = [40, 136, 232];
const CARDS = [
  [104, 148],
  [104, 148],
  [104, 148, 192],
];

function LockedBoardScene({ label }: { label: string }) {
  return (
    <svg
      viewBox="0 0 360 280"
      width="360"
      height="280"
      fill="none"
      role="img"
      aria-label={label}
      className="h-auto max-w-full"
    >
      {/* khung board */}
      <rect
        className="er-draw"
        pathLength="1"
        x="24"
        y="24"
        width="312"
        height="232"
        rx="16"
        fill="var(--card)"
        stroke="var(--line-strong)"
        strokeWidth="1.5"
      />
      <line
        className="er-draw"
        pathLength="1"
        x1="24"
        y1="60"
        x2="336"
        y2="60"
        stroke="var(--line)"
        strokeWidth="1.5"
        style={drawDelay(0.15)}
      />
      <line
        className="er-draw"
        pathLength="1"
        x1="44"
        y1="42"
        x2="112"
        y2="42"
        stroke="var(--line-strong)"
        strokeWidth="4"
        strokeLinecap="round"
        style={drawDelay(0.2)}
      />
      <circle
        className="er-draw"
        pathLength="1"
        cx="312"
        cy="42"
        r="7"
        stroke="var(--line-strong)"
        strokeWidth="1.5"
        style={drawDelay(0.25)}
      />
      <circle
        className="er-draw"
        pathLength="1"
        cx="294"
        cy="42"
        r="7"
        stroke="var(--line-strong)"
        strokeWidth="1.5"
        style={drawDelay(0.3)}
      />

      {/* ba cột và các thẻ: nét mờ hơn 404 vì board đã ngoài tầm với */}
      {LANES.map((x, li) => (
        <g key={x}>
          <rect
            className="er-draw"
            pathLength="1"
            x={x}
            y="76"
            width="88"
            height="164"
            rx="12"
            stroke="var(--line)"
            strokeWidth="1.5"
            style={drawDelay(0.25 + li * 0.1)}
          />
          <line
            className="er-draw"
            pathLength="1"
            x1={x + 12}
            y1="92"
            x2={x + 44}
            y2="92"
            stroke="var(--line)"
            strokeWidth="3"
            strokeLinecap="round"
            style={drawDelay(0.4 + li * 0.1)}
          />
          {CARDS[li].map((y, ci) => (
            <g key={y}>
              <rect
                className="er-draw"
                pathLength="1"
                x={x + 8}
                y={y}
                width="72"
                height="36"
                rx="8"
                fill="var(--card)"
                stroke="var(--line)"
                strokeWidth="1.5"
                style={drawDelay(0.5 + li * 0.1 + ci * 0.08)}
              />
              <line
                className="er-draw"
                pathLength="1"
                x1={x + 18}
                y1={y + 14}
                x2={x + 58}
                y2={y + 14}
                stroke="var(--line)"
                strokeWidth="3"
                strokeLinecap="round"
                style={drawDelay(0.65 + li * 0.1 + ci * 0.08)}
              />
            </g>
          ))}
        </g>
      ))}

      {/* huy hiệu ổ khoá đè lên giữa board */}
      <circle
        className="er-fade"
        cx="180"
        cy="158"
        r="46"
        fill="var(--card)"
        stroke="var(--accent-line)"
        strokeWidth="1.5"
        strokeDasharray="5 4"
        style={drawDelay(0.9)}
      />
      {/* quai khoá */}
      <path
        className="er-draw"
        pathLength="1"
        d="M 165 150 V 137 A 15 15 0 0 1 195 137 V 150"
        stroke="var(--accent)"
        strokeWidth="2.5"
        strokeLinecap="round"
        style={drawDelay(1)}
      />
      {/* thân khoá */}
      <rect
        className="er-draw"
        pathLength="1"
        x="154"
        y="150"
        width="52"
        height="40"
        rx="9"
        fill="var(--card)"
        stroke="var(--accent)"
        strokeWidth="2.5"
        style={drawDelay(1.1)}
      />
      {/* lỗ khoá */}
      <circle
        className="er-fade"
        cx="180"
        cy="166"
        r="4"
        fill="var(--accent)"
        style={drawDelay(1.35)}
      />
      <line
        className="er-draw"
        pathLength="1"
        x1="180"
        y1="169"
        x2="180"
        y2="179"
        stroke="var(--accent)"
        strokeWidth="2.5"
        strokeLinecap="round"
        style={drawDelay(1.4)}
      />
    </svg>
  );
}

/**
 * Trang 403: axios chuyển sang đây khi API trả 403 NOT_BOARD_MEMBER cho board
 * đang mở (bị gỡ khỏi board). Nằm ngoài khung app, dùng khung chung ErrorPage.
 */
export default function ForbiddenPage() {
  const { t } = useTranslation();

  return (
    <ErrorPage
      kicker={t('forbidden.kicker')}
      heading={t('forbidden.heading')}
      description={t('forbidden.description')}
      action={{ href: '/dashboard', label: t('forbidden.goHome') }}
      scene={<LockedBoardScene label={t('forbidden.sceneLabel')} />}
    />
  );
}
