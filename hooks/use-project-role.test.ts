import { describe, expect, it, vi } from 'vitest';

// Hook kéo theo redux hooks / axios; test chỉ cần helper pure.
vi.mock('@/lib/apis/board', () => ({ BoardService: {} }));
vi.mock('@/redux/hooks', () => ({ useAppSelector: () => undefined }));

const { withFallbackRole } = await import('./use-project-role');
type ProjectRoleInfo = import('./use-project-role').ProjectRoleInfo;

const unknown = (isLoading: boolean): ProjectRoleInfo => ({
  role: null,
  isManager: false,
  isContributor: false,
  isGuest: false,
  isReady: false,
  isLoading,
});
const ready = (
  role: 'ADMIN' | 'GUEST',
  isContributor: boolean
): ProjectRoleInfo => ({
  role,
  isManager: role === 'ADMIN',
  isContributor,
  isGuest: role === 'GUEST',
  isReady: true,
  isLoading: false,
});

describe('withFallbackRole', () => {
  it('danh sách dự án đã có vai trò → dùng nó, bỏ qua nguồn dự phòng', () => {
    const result = withFallbackRole(ready('GUEST', false), {
      role: 'ADMIN',
      isLoading: true,
    });
    expect(result.role).toBe('GUEST');
    expect(result.isContributor).toBe(false);
    expect(result.isLoading).toBe(false);
  });

  it('danh sách dự án chưa có → lấy vai trò từ danh sách thành viên', () => {
    const guest = withFallbackRole(unknown(false), {
      role: 'GUEST',
      isLoading: false,
    });
    expect(guest).toMatchObject({
      isReady: true,
      isGuest: true,
      isContributor: false,
      isLoading: false,
    });

    // Danh sách dự án còn đang tải nhưng nguồn dự phòng đã trả lời → hết chờ.
    const member = withFallbackRole(unknown(true), {
      role: 'MEMBER',
      isLoading: false,
    });
    expect(member).toMatchObject({
      isReady: true,
      isContributor: true,
      isLoading: false,
    });
  });

  it('cả hai chưa có → còn "đang tải" chừng nào một nguồn còn tải', () => {
    const none = { role: null };
    expect(
      withFallbackRole(unknown(true), { ...none, isLoading: false })
    ).toMatchObject({ isReady: false, isLoading: true });
    expect(
      withFallbackRole(unknown(false), { ...none, isLoading: true })
    ).toMatchObject({ isReady: false, isLoading: true });
    expect(
      withFallbackRole(unknown(false), { ...none, isLoading: false })
    ).toMatchObject({ isReady: false, isLoading: false });
  });
});
