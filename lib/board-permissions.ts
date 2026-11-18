import { MemberRole } from '@/config/enum';
import type { BoardMemberRole, EntityId } from '@/config/interface';

/**
 * Quyền quản lý thành viên / lời mời ở FE. PHẢI khớp với BE
 * (`ensureCanManageBoardRole` trong `board-access.service.ts` và
 * `ensureNotSelf` trong `boards.service.ts`):
 *  - Chỉ ADMIN và PM được quản lý.
 *  - PM không được cấp role ADMIN, không được đụng vào thành viên / lời mời
 *    đang là ADMIN.
 *  - Không ai tự đổi role hay tự gỡ chính mình ở màn này.
 *
 * Đây chỉ là để ẩn thao tác chắc chắn bị BE từ chối; quyền thật do BE quyết.
 * Luật "không hạ / gỡ ADMIN cuối cùng" phụ thuộc dữ liệu nên để BE báo lỗi.
 */

type Role = BoardMemberRole | null | undefined;

const isManagerRole = (role: Role): boolean =>
  role === MemberRole.ADMINISTRATOR || role === MemberRole.PROJECT_MANAGER;

/** Actor có được gán (hoặc mời với) role `targetRole` không. */
export const canAssignRole = (
  actorRole: Role,
  targetRole: BoardMemberRole
): boolean => {
  if (!isManagerRole(actorRole)) return false;
  return (
    actorRole === MemberRole.ADMINISTRATOR ||
    targetRole !== MemberRole.ADMINISTRATOR
  );
};

/** Các role actor được chọn trong popup mời / đổi vai trò. */
export const getAssignableRoles = (actorRole: Role): BoardMemberRole[] =>
  (
    [
      MemberRole.MEMBER,
      MemberRole.PROJECT_MANAGER,
      MemberRole.GUEST,
      MemberRole.ADMINISTRATOR,
    ] as BoardMemberRole[]
  ).filter(role => canAssignRole(actorRole, role));

/** Actor có được đổi role / gỡ thành viên này không. */
export const canManageMember = (
  actorRole: Role,
  actorUserId: EntityId | null | undefined,
  member: { userId: EntityId; role: BoardMemberRole }
): boolean => {
  if (!isManagerRole(actorRole)) return false;
  if (actorUserId == null || member.userId === actorUserId) return false;
  return (
    actorRole === MemberRole.ADMINISTRATOR ||
    member.role !== MemberRole.ADMINISTRATOR
  );
};

/** Actor có được gửi lại / thu hồi lời mời mang role này không. */
export const canManageInvitation = (
  actorRole: Role,
  invitationRole: BoardMemberRole
): boolean => canAssignRole(actorRole, invitationRole);
