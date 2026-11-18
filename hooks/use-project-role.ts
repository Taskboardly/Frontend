'use client';

import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { BoardService } from '@/lib/apis/board';
import { useAppSelector } from '@/redux/hooks';
import { selectCurrentUser } from '@/redux/user/userSlice';
import { selectCurrentActiveBoard } from '@/redux/activeBoard/activeBoardSlice';
import { getRoleFlags, type BoardRoleInfo } from '@/hooks/use-board-role';
import type { BoardMemberRole, EntityId } from '@/config/interface';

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
export interface ProjectRoleInfo extends BoardRoleInfo {
  /**
   * true khi chưa biết vai trò VÌ danh sách dự án còn đang tải (lần đầu, đang
   * thử lại, hoặc đang tải lại mà bản trong cache chưa có dự án này). Nơi nào
   * không được để lộ nút / form trước khi biết vai trò thì chờ cờ này tắt.
   * Tải lỗi hẳn thì cờ tắt và `isReady` vẫn false: FE không biết vai trò, BE
   * vẫn là nơi chặn.
   */
  isLoading: boolean;
}

export function useProjectRole(projectId?: EntityId | string): ProjectRoleInfo {
  const currentUser = useAppSelector(selectCurrentUser);
  const activeBoard = useAppSelector(selectCurrentActiveBoard);
  const { data, isFetching } = useQuery({
    queryKey: ['dashboard-boards'],
    queryFn: () => BoardService.getBoard(),
    staleTime: 30 * 1000,
    enabled: projectId != null,
  });

  return useMemo<ProjectRoleInfo>(() => {
    const notReady: ProjectRoleInfo = {
      role: null,
      isManager: false,
      isContributor: false,
      isGuest: false,
      isReady: false,
      isLoading: isFetching,
    };
    if (projectId == null || !currentUser) return notReady;

    const id = String(projectId);
    const board =
      data?.items.find(item => String(item.id) === id) ??
      (activeBoard && String(activeBoard.id) === id ? activeBoard : undefined);
    const member = board?.members?.find(m => m.userId === currentUser.id);
    if (!member) return notReady;

    return { ...getRoleFlags(member.role), isReady: true, isLoading: false };
  }, [projectId, currentUser, activeBoard, data, isFetching]);
}

/**
 * Ghép vai trò từ danh sách dự án với một nguồn dự phòng (thường là danh sách
 * thành viên mà màn đó đã tải sẵn qua `useUserBoard`). Danh sách dự án thắng
 * khi đã có; chưa có thì dùng nguồn dự phòng; cả hai chưa có thì còn "đang
 * tải" chừng nào một trong hai nguồn còn đang tải.
 */
export function withFallbackRole(
  projectRole: ProjectRoleInfo,
  fallback: { role: BoardMemberRole | null; isLoading: boolean }
): ProjectRoleInfo {
  if (projectRole.isReady) return projectRole;
  if (fallback.role) {
    return { ...getRoleFlags(fallback.role), isReady: true, isLoading: false };
  }
  return {
    ...projectRole,
    isLoading: projectRole.isLoading || fallback.isLoading,
  };
}
