'use client';

import { useEffect } from 'react';
import { useUnreadCount } from '@/hooks/use-notification';
import { formatUnreadBadge } from './NotificationList';
import {
  drawBadgedFavicon,
  loadFaviconImage,
  originalFaviconHref,
  setFaviconHref,
} from './favicon-badge';

/**
 * Component rỗng: hiện số thông báo chưa đọc trên favicon của tab (cùng số
 * với chuông ở sidebar, cập nhật realtime qua socket). Không còn thông báo
 * chưa đọc, hoặc rời khu vực đã đăng nhập, thì trả lại favicon gốc.
 */
export function FaviconBadge() {
  const { unreadCount, isUnreadCountLoading } = useUnreadCount();
  const label =
    !isUnreadCountLoading && unreadCount > 0
      ? formatUnreadBadge(unreadCount)
      : '';

  useEffect(() => {
    if (!label) {
      setFaviconHref(null);
      return;
    }

    let cancelled = false;
    let observer: MutationObserver | undefined;

    loadFaviconImage(originalFaviconHref())
      .then(icon => {
        if (cancelled) return;
        const badgedHref = drawBadgedFavicon(icon, label);
        if (!badgedHref) return;
        setFaviconHref(badgedHref);

        // Next có thể vẽ lại <link rel="icon"> trong <head> khi chuyển trang
        // → gắn lại badge cho thẻ mới.
        observer = new MutationObserver(() => setFaviconHref(badgedHref));
        observer.observe(document.head, {
          childList: true,
          subtree: true,
          attributes: true,
          attributeFilter: ['href'],
        });
      })
      .catch(() => {
        // Không tải được icon gốc: giữ nguyên favicon, chuông vẫn có số.
      });

    return () => {
      cancelled = true;
      observer?.disconnect();
    };
  }, [label]);

  // Đăng xuất / rời layout chính: bỏ badge.
  useEffect(() => () => setFaviconHref(null), []);

  return null;
}
