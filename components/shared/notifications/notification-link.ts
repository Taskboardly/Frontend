import { NotificationType } from '@/config/enum';
import type { EntityId, Notification } from '@/config/interface';
import { issueHref, issueRefFromPath, matchesIssueRef } from '@/lib/issue-ref';

const boardHref = (boardId: EntityId | null): string | null =>
  boardId ? `/project/${boardId}/issues` : null;

const cardHref = (n: Notification): string | null => {
  if (!n.boardId) return null;
  if (!n.cardId) return boardHref(n.boardId);
  return issueHref(n.boardId, { id: n.cardId, cardCode: n.payload.cardCode });
};

/** Điều hướng theo type (README 4.8). Chỉ sinh path nội bộ, không nhận URL từ payload. */
export const getNotificationHref = (n: Notification): string | null => {
  switch (n.type) {
    case NotificationType.CARD_ASSIGNED:
    case NotificationType.CARD_UPDATED:
    case NotificationType.CARD_STATUS_CHANGED:
    case NotificationType.COMMENT_MENTIONED:
    case NotificationType.CARD_DUE_SOON:
    case NotificationType.CARD_OVERDUE:
      return cardHref(n);
    case NotificationType.BOARD_INVITED:
      return n.payload.invitationToken
        ? `/invitations/${encodeURIComponent(n.payload.invitationToken)}`
        : '/dashboard';
    case NotificationType.INVITATION_ACCEPTED:
    case NotificationType.MEMBER_ROLE_CHANGED:
      return boardHref(n.boardId) ?? '/dashboard';
    default: {
      // Type mới FE chưa biết: cố gắng về board, không crash.
      const exhaustive: never = n.type;
      void exhaustive;
      return boardHref(n.boardId);
    }
  }
};

/** Đang mở đúng card này (URL chứa mã ticket hoặc id) → không toast. */
export const isViewingCard = (
  pathname: string,
  n: Pick<Notification, 'cardId' | 'payload'>
): boolean =>
  !!n.cardId &&
  matchesIssueRef(issueRefFromPath(pathname), {
    id: n.cardId,
    cardCode: n.payload?.cardCode,
  });
