import { afterEach, describe, expect, it, vi } from 'vitest';
import { QueryClient } from '@tanstack/react-query';

// Hook kéo theo redux hooks / axios / socket.io-client; test chỉ cần helper pure.
vi.mock('@/lib/apis/notification', () => ({ NotificationService: {} }));
vi.mock('@/lib/apis/board', () => ({ BoardService: {} }));
vi.mock('@/utils/authorizeAxios', () => ({ refreshAccessToken: vi.fn() }));
vi.mock('@/redux/hooks', () => ({
  useAppDispatch: () => vi.fn(),
  useAppSelector: () => undefined,
}));
vi.mock('@/lib/socket', () => ({
  getNotificationSocket: () => null,
  SOCKET_AUTH_ERRORS: {},
  SOCKET_EVENTS: {},
}));

const {
  applyBoardMemberRemoved,
  boardIdFromPath,
  FORBIDDEN_PATH,
  refreshRoleSourcesIfRoleChanged,
} = await import('./use-notification-socket');
const { NotificationType } = await import('@/config/enum');
const { activeBoardReducer, clearActiveBoardIfMatch } =
  await import('@/redux/activeBoard/activeBoardSlice');
type Board = import('@/config/interface').Board;

const setup = (pathname: string) => {
  const queryClient = new QueryClient();
  queryClient.setQueryData(['dashboard-boards'], { items: [{ id: 5 }] });
  const invalidate = vi.spyOn(queryClient, 'invalidateQueries');
  const dispatch = vi.fn();
  const replace = vi.fn();
  const deps = { queryClient, dispatch, location: { pathname, replace } };
  return { invalidate, dispatch, replace, deps };
};

afterEach(() => {
  vi.clearAllMocks();
});

describe('boardIdFromPath', () => {
  it('lấy boardId từ các trang con của /project/{id}', () => {
    expect(boardIdFromPath('/project/5')).toBe('5');
    expect(boardIdFromPath('/project/5/board')).toBe('5');
    expect(boardIdFromPath('/project/5/issues/12')).toBe('5');
  });

  it('không nhận nhầm board khác hoặc trang ngoài board', () => {
    expect(boardIdFromPath('/project/55/board')).toBe('55');
    expect(boardIdFromPath('/project/abc')).toBeUndefined();
    expect(boardIdFromPath('/dashboard')).toBeUndefined();
    expect(boardIdFromPath('/projects/5')).toBeUndefined();
  });
});

describe('applyBoardMemberRemoved', () => {
  const payload = { boardId: 5, boardTitle: 'E2E Sample' };

  it('đang mở chính board bị gỡ → replace sang /403 ngay, không đụng cache', () => {
    const { deps, replace, invalidate, dispatch } = setup('/project/5/board');

    expect(applyBoardMemberRemoved(payload, deps)).toBe('redirected');

    expect(replace).toHaveBeenCalledTimes(1);
    expect(replace).toHaveBeenCalledWith(FORBIDDEN_PATH);
    expect(FORBIDDEN_PATH).toBe('/403');
    expect(invalidate).not.toHaveBeenCalled();
    expect(dispatch).not.toHaveBeenCalled();
  });

  it('đang mở trang con của board bị gỡ (issue detail) → cũng sang /403', () => {
    const { deps, replace } = setup('/project/5/issues/12');

    applyBoardMemberRemoved(payload, deps);

    expect(replace).toHaveBeenCalledWith('/403');
  });

  it('đang ở board khác → giữ trang, invalidate danh sách dự án, bỏ activeBoard trùng id', () => {
    const { deps, replace, invalidate, dispatch } = setup('/project/55/board');

    expect(applyBoardMemberRemoved(payload, deps)).toBe('invalidated');

    expect(replace).not.toHaveBeenCalled();
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: ['dashboard-boards'],
    });
    expect(dispatch).toHaveBeenCalledWith(clearActiveBoardIfMatch(5));
  });

  it('đang ở Dashboard → giữ trang, chỉ làm mới danh sách dự án', () => {
    const { deps, replace, invalidate } = setup('/dashboard');

    applyBoardMemberRemoved(payload, deps);

    expect(replace).not.toHaveBeenCalled();
    expect(invalidate).toHaveBeenCalledTimes(1);
  });
});

describe('activeBoard.clearActiveBoardIfMatch', () => {
  const board = (id: number) => ({ id, title: `B${id}` }) as unknown as Board;

  it('xoá board đang active khi đúng id bị gỡ', () => {
    const state = activeBoardReducer(
      { currentActiveBoard: board(5) },
      clearActiveBoardIfMatch(5)
    );
    expect(state.currentActiveBoard).toBeNull();
  });

  it('giữ nguyên khi board đang active là board khác hoặc chưa có', () => {
    expect(
      activeBoardReducer(
        { currentActiveBoard: board(7) },
        clearActiveBoardIfMatch(5)
      ).currentActiveBoard
    ).toEqual(board(7));
    expect(
      activeBoardReducer(
        { currentActiveBoard: null },
        clearActiveBoardIfMatch(5)
      ).currentActiveBoard
    ).toBeNull();
  });
});

describe('refreshRoleSourcesIfRoleChanged', () => {
  it('thông báo đổi vai trò → làm mới danh sách dự án và danh sách thành viên', () => {
    const invalidateQueries = vi.fn();
    const refreshed = refreshRoleSourcesIfRoleChanged(
      { type: NotificationType.MEMBER_ROLE_CHANGED },
      { invalidateQueries }
    );

    expect(refreshed).toBe(true);
    expect(invalidateQueries).toHaveBeenCalledWith({
      queryKey: ['dashboard-boards'],
    });
    expect(invalidateQueries).toHaveBeenCalledWith({
      queryKey: ['users', 'board'],
    });
  });

  it('thông báo loại khác → không đụng cache vai trò', () => {
    const invalidateQueries = vi.fn();
    const refreshed = refreshRoleSourcesIfRoleChanged(
      { type: NotificationType.CARD_ASSIGNED },
      { invalidateQueries }
    );

    expect(refreshed).toBe(false);
    expect(invalidateQueries).not.toHaveBeenCalled();
  });
});
