import type { EntityId } from '@/config/interface';

/** Phần tối thiểu của một ticket để dựng link. */
export interface IssueRef {
  id: EntityId;
  cardCode?: string | null;
}

const NUMERIC_ID = /^[1-9]\d*$/;
const ISSUE_PATH = /^\/project\/[^/]+\/issues\/([^/]+)(?:\/|$)/;

/** Link chi tiết ticket theo mã ("TBL-53"); thiếu mã thì dùng id (trang nhận cả hai). */
export const issueHref = (boardId: string | number, issue: IssueRef): string =>
  `/project/${boardId}/issues/${encodeURIComponent(issue.cardCode || String(issue.id))}`;

/** Tham số URL bật chế độ trang riêng cho chi tiết issue. */
export const FULL_VIEW_PARAM = 'view';
export const FULL_VIEW_VALUE = 'full';

/** Link mở issue thành trang riêng (dùng cho mã ticket). */
export const issueFullPageHref = (
  boardId: string | number,
  issue: IssueRef
): string =>
  `${issueHref(boardId, issue)}?${FULL_VIEW_PARAM}=${FULL_VIEW_VALUE}`;

/** Đoạn cuối URL chi tiết ticket: toàn chữ số là id (link cũ), còn lại là mã. */
export const parseIssueRef = (
  value?: string | null
): { id?: EntityId; code?: string } => {
  if (!value) return {};
  let decoded = value;
  try {
    decoded = decodeURIComponent(value);
  } catch {
    // Chuỗi % không hợp lệ: giữ nguyên, tra theo mã sẽ báo không tìm thấy.
  }
  if (NUMERIC_ID.test(decoded)) return { id: Number(decoded) };
  return { code: decoded.toUpperCase() };
};

/** Lấy id / mã ticket từ pathname; undefined khi không ở trang chi tiết. */
export const issueRefFromPath = (pathname: string): string | undefined =>
  ISSUE_PATH.exec(pathname)?.[1];

/** `ref` trên URL (id hoặc mã) có trỏ tới ticket này không. */
export const matchesIssueRef = (
  ref: string | null | undefined,
  issue: IssueRef
): boolean => {
  const { id, code } = parseIssueRef(ref);
  if (id !== undefined) return id === issue.id;
  return !!code && code === issue.cardCode?.toUpperCase();
};
