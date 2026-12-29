'use client';

import type { ComponentProps } from 'react';
import Link from 'next/link';
import { useOptionalAiAssistant } from './ai-assistant-provider';

/** Dưới bề rộng này khung chat phủ kín màn hình (khớp `md:` của AiDrawer). */
const FULL_SCREEN_DRAWER = '(max-width: 767px)';

/**
 * Link mở ticket từ khung chat. Trên màn hẹp khung chat che hết trang nên đóng
 * lại để thấy ticket vừa mở.
 */
export function AiIssueLink({
  onClick,
  ...props
}: ComponentProps<typeof Link>) {
  const assistant = useOptionalAiAssistant();
  return (
    <Link
      {...props}
      onClick={event => {
        onClick?.(event);
        const newTab = event.ctrlKey || event.metaKey || event.shiftKey;
        if (!newTab && window.matchMedia(FULL_SCREEN_DRAWER).matches)
          assistant?.close();
      }}
    />
  );
}
