'use client';

import { useTranslation } from 'react-i18next';
import { ErrorPage, drawDelay } from '@/components/error-page';

/*
 * Hình minh hoạ là nét vẽ của chính cái board: ba cột, các thẻ, và một ô trống
 * đang được kính lúp tìm. Khung trang + animation nét vẽ ở components/error-page.
 */
const LANES = [40, 136, 232];
const CARDS = [
  [104, 148],
  [104, 148],
  [104, 148, 192],
];
/** [lane, card] bị thiếu */
const MISSING: [number, number] = [1, 1];

function MissingCardScene({ label }: { label: string }) {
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

      {/* ba cột và các thẻ */}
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
            stroke="var(--line-strong)"
            strokeWidth="3"
            strokeLinecap="round"
            style={drawDelay(0.4 + li * 0.1)}
          />
          {CARDS[li].map((y, ci) =>
            MISSING[0] === li && MISSING[1] === ci ? null : (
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
                  stroke="var(--line-strong)"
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
                  stroke="var(--line-strong)"
                  strokeWidth="3"
                  strokeLinecap="round"
                  style={drawDelay(0.65 + li * 0.1 + ci * 0.08)}
                />
                <line
                  className="er-draw"
                  pathLength="1"
                  x1={x + 18}
                  y1={y + 24}
                  x2={x + 42}
                  y2={y + 24}
                  stroke="var(--line)"
                  strokeWidth="3"
                  strokeLinecap="round"
                  style={drawDelay(0.7 + li * 0.1 + ci * 0.08)}
                />
              </g>
            )
          )}
        </g>
      ))}

      {/* ô trống của thẻ bị thiếu */}
      <rect
        className="er-fade"
        x="144"
        y="148"
        width="72"
        height="36"
        rx="8"
        stroke="var(--accent-line)"
        strokeWidth="1.5"
        strokeDasharray="5 4"
        style={drawDelay(0.9)}
      />

      {/* kính lúp đang tìm */}
      <circle
        className="er-draw"
        pathLength="1"
        cx="208"
        cy="196"
        r="15"
        fill="var(--card)"
        stroke="var(--accent)"
        strokeWidth="2.5"
        style={drawDelay(1)}
      />
      <line
        className="er-draw"
        pathLength="1"
        x1="219"
        y1="207"
        x2="231"
        y2="219"
        stroke="var(--accent)"
        strokeWidth="3"
        strokeLinecap="round"
        style={drawDelay(1.25)}
      />
    </svg>
  );
}

/** Trang 404: nằm ngoài khung app, dùng khung chung ErrorPage. */
export default function NotFound() {
  const { t } = useTranslation();

  return (
    <ErrorPage
      kicker={t('notFound.kicker')}
      heading={t('notFound.heading')}
      description={t('notFound.description')}
      action={{ href: '/dashboard', label: t('notFound.goHome') }}
      scene={<MissingCardScene label={t('notFound.sceneLabel')} />}
    />
  );
}
