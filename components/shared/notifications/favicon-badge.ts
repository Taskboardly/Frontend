/**
 * Vẽ số thông báo chưa đọc lên favicon của tab: lấy icon gốc (`app/icon.svg`
 * do Next gắn vào `<link rel="icon">`), vẽ lên canvas kèm một badge đỏ ở góc
 * trên phải, rồi thay `href` của các thẻ icon bằng PNG vừa vẽ. Trả về icon gốc
 * khi không còn thông báo chưa đọc.
 */

/** Cạnh canvas (px); trình duyệt tự thu về 16/32px, vẽ lớn để nét trên màn HiDPI. */
export const FAVICON_SIZE = 64;
/** Chiều cao badge: đủ lớn để đọc được số khi favicon chỉ còn 16px. */
const BADGE_HEIGHT = 38;
/** Khe trong suốt quanh badge để tách badge khỏi icon trên mọi màu tab. */
const BADGE_RING = 4;
/** Lề ngang của chữ trong badge dạng viên thuốc (2 ký tự trở lên). */
const BADGE_PADDING_X = 6;
const BADGE_FONT_SIZE = 30;
const BADGE_COLOR = '#dc2626'; // --danger
const BADGE_TEXT_COLOR = '#ffffff';
const BADGE_FONT_FAMILY =
  "system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

const ORIGINAL_HREF_ATTR = 'data-original-href';
const ORIGINAL_TYPE_ATTR = 'data-original-type';
const DEFAULT_ICON_HREF = '/icon.svg';
const BADGED_ICON_TYPE = 'image/png';

export interface BadgeLayout {
  x: number;
  y: number;
  width: number;
  height: number;
  fontSize: number;
}

const badgeFont = (fontSize: number) =>
  `700 ${fontSize}px ${BADGE_FONT_FAMILY}`;

/**
 * Vị trí và cỡ chữ của badge, sát góc trên phải. Một ký tự → hình tròn; dài
 * hơn → viên thuốc rộng theo chữ, tối đa bằng cạnh icon (chữ co lại cho vừa).
 * `textWidth` là độ rộng chữ đo ở cỡ `BADGE_FONT_SIZE`.
 */
export const layoutBadge = (label: string, textWidth: number): BadgeLayout => {
  const height = BADGE_HEIGHT;
  const paddingX = label.length > 1 ? BADGE_PADDING_X : 0;
  const maxTextWidth = FAVICON_SIZE - paddingX * 2;
  const scale = textWidth > maxTextWidth ? maxTextWidth / textWidth : 1;
  const fontSize = Math.floor(BADGE_FONT_SIZE * scale);
  const width = Math.min(
    FAVICON_SIZE,
    Math.max(height, textWidth * scale + paddingX * 2)
  );

  return { x: FAVICON_SIZE - width, y: 0, width, height, fontSize };
};

/** Hình viên thuốc (đầu tròn); rộng bằng cao thì thành hình tròn. */
const pillPath = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number
) => {
  const r = height / 2;
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.arc(x + width - r, y + r, r, -Math.PI / 2, Math.PI / 2);
  ctx.lineTo(x + r, y + height);
  ctx.arc(x + r, y + r, r, Math.PI / 2, (Math.PI * 3) / 2);
  ctx.closePath();
};

/** Vẽ icon + badge, trả về data URL PNG (null nếu trình duyệt không có canvas 2D). */
export const drawBadgedFavicon = (
  icon: CanvasImageSource,
  label: string
): string | null => {
  const canvas = document.createElement('canvas');
  canvas.width = FAVICON_SIZE;
  canvas.height = FAVICON_SIZE;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.drawImage(icon, 0, 0, FAVICON_SIZE, FAVICON_SIZE);

  ctx.font = badgeFont(BADGE_FONT_SIZE);
  const { x, y, width, height, fontSize } = layoutBadge(
    label,
    ctx.measureText(label).width
  );

  // Khoét một viền trong suốt quanh badge
  ctx.globalCompositeOperation = 'destination-out';
  pillPath(
    ctx,
    x - BADGE_RING,
    y - BADGE_RING,
    width + BADGE_RING * 2,
    height + BADGE_RING * 2
  );
  ctx.fill();

  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = BADGE_COLOR;
  pillPath(ctx, x, y, width, height);
  ctx.fill();

  // Căn giữa theo khung chữ thật (không theo baseline) để số không lệch.
  ctx.font = badgeFont(fontSize);
  ctx.fillStyle = BADGE_TEXT_COLOR;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  const metrics = ctx.measureText(label);
  const textY =
    y +
    height / 2 +
    (metrics.actualBoundingBoxAscent - metrics.actualBoundingBoxDescent) / 2;
  ctx.fillText(label, x + width / 2, textY);

  return canvas.toDataURL(BADGED_ICON_TYPE);
};

const iconLinks = () =>
  Array.from(
    document.head.querySelectorAll<HTMLLinkElement>('link[rel~="icon"]')
  );

/** URL của favicon gốc (kể cả khi đang hiện badge). */
export const originalFaviconHref = (): string => {
  const link = iconLinks()[0];
  return (
    link?.getAttribute(ORIGINAL_HREF_ATTR) ||
    link?.getAttribute('href') ||
    DEFAULT_ICON_HREF
  );
};

/**
 * Đặt favicon của tab. `href` = data URL có badge; `null` = trả lại icon gốc.
 * Chỉ ghi khi giá trị khác để MutationObserver gọi lại hàm này không bị lặp.
 */
export const setFaviconHref = (href: string | null) => {
  for (const link of iconLinks()) {
    if (href) {
      if (!link.hasAttribute(ORIGINAL_HREF_ATTR)) {
        link.setAttribute(ORIGINAL_HREF_ATTR, link.getAttribute('href') ?? '');
        link.setAttribute(ORIGINAL_TYPE_ATTR, link.getAttribute('type') ?? '');
      }
      if (link.getAttribute('href') !== href) link.setAttribute('href', href);
      if (link.getAttribute('type') !== BADGED_ICON_TYPE) {
        link.setAttribute('type', BADGED_ICON_TYPE);
      }
      continue;
    }

    const originalHref = link.getAttribute(ORIGINAL_HREF_ATTR);
    if (originalHref === null) continue;
    const originalType = link.getAttribute(ORIGINAL_TYPE_ATTR);
    link.setAttribute('href', originalHref);
    if (originalType) link.setAttribute('type', originalType);
    else link.removeAttribute('type');
    link.removeAttribute(ORIGINAL_HREF_ATTR);
    link.removeAttribute(ORIGINAL_TYPE_ATTR);
  }
};

const imageCache = new Map<string, Promise<HTMLImageElement>>();

/** Tải icon gốc một lần (cùng origin nên canvas không bị "taint"). */
export const loadFaviconImage = (src: string): Promise<HTMLImageElement> => {
  const cached = imageCache.get(src);
  if (cached) return cached;

  const promise = new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Cannot load favicon: ${src}`));
    image.src = src;
  });
  imageCache.set(src, promise);
  promise.catch(() => imageCache.delete(src));
  return promise;
};
