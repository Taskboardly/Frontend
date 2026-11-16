'use client';

import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { BoardService } from '@/lib/apis/board';
import { useAppSelector } from '@/redux/hooks';
import { selectCurrentUser } from '@/redux/user/userSlice';
import { selectCurrentActiveBoard } from '@/redux/activeBoard/activeBoardSlice';
import { getRoleFlags, type BoardRoleInfo } from '@/hooks/use-board-role';
import type { EntityId } from '@/config/interface';

/**
 * Vai trò của người dùng hiện tại trên một dự án, dùng được ở MỌI trang trong
 * dự án (Issues, Gantt, thêm công việc, sidebar), không chỉ trang Board.
 *
 * `useBoardRole` đọc board đang active trong Redux, mà board đó chỉ được nạp ở
 * trang Board. Hook này đọc danh sách dự án (cùng key `dashboard-boards` với
 * Dashboard và sidebar, đã có `members`), dự phòng bằng board active.
 *
 * Chưa xác định được (`isReady === false`) thì coi như KHÔNG có quyền để tránh
 * chớp nút rồi mới ẩn.
 */
export function useProjectRole(projectId?: EntityId | string): BoardRoleInfo {
  const currentUser = useAppSelector(selectCurrentUser);
  const activeBoard = useAppSelector(selectCurrentActiveBoard);
  const { data } = useQuery({
    queryKey: ['dashboard-boards'],
    queryFn: () => BoardService.getBoard(),
    staleTime: 30 * 1000,
    enabled: projectId != null,
  });

  return useMemo<BoardRoleInfo>(() => {
    const notReady: BoardRoleInfo = {
      role: null,
      isManager: false,
      isContributor: false,
      isGuest: false,
      isReady: false,
    };
    if (projectId == null || !currentUser) return notReady;

    const id = String(projectId);
    const board =
      data?.items.find(item => String(item.id) === id) ??
      (activeBoard && String(activeBoard.id) === id ? activeBoard : undefined);
    const member = board?.members?.find(m => m.userId === currentUser.id);
    if (!member) return notReady;

    return { ...getRoleFlags(member.role), isReady: true };
  }, [projectId, currentUser, activeBoard, data]);
}
