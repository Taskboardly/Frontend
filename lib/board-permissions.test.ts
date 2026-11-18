import { describe, expect, it } from 'vitest';
import {
  canAssignRole,
  canManageInvitation,
  canManageMember,
  getAssignableRoles,
} from './board-permissions';

describe('canAssignRole', () => {
  it('ADMIN cấp được mọi role', () => {
    expect(canAssignRole('ADMIN', 'ADMIN')).toBe(true);
    expect(canAssignRole('ADMIN', 'GUEST')).toBe(true);
  });

  it('PM cấp được mọi role trừ ADMIN', () => {
    expect(canAssignRole('PM', 'PM')).toBe(true);
    expect(canAssignRole('PM', 'MEMBER')).toBe(true);
    expect(canAssignRole('PM', 'GUEST')).toBe(true);
    expect(canAssignRole('PM', 'ADMIN')).toBe(false);
  });

  it('MEMBER, GUEST và role chưa biết không cấp được role nào', () => {
    expect(canAssignRole('MEMBER', 'GUEST')).toBe(false);
    expect(canAssignRole('GUEST', 'GUEST')).toBe(false);
    expect(canAssignRole(null, 'MEMBER')).toBe(false);
    expect(canAssignRole(undefined, 'MEMBER')).toBe(false);
  });
});

describe('getAssignableRoles', () => {
  it('ADMIN thấy đủ 4 role, PM không thấy ADMIN', () => {
    expect(getAssignableRoles('ADMIN')).toEqual([
      'MEMBER',
      'PM',
      'GUEST',
      'ADMIN',
    ]);
    expect(getAssignableRoles('PM')).toEqual(['MEMBER', 'PM', 'GUEST']);
  });

  it('không phải manager thì danh sách rỗng', () => {
    expect(getAssignableRoles('MEMBER')).toEqual([]);
    expect(getAssignableRoles(null)).toEqual([]);
  });
});

describe('canManageMember', () => {
  const admin = { userId: 1, role: 'ADMIN' as const };
  const pm = { userId: 2, role: 'PM' as const };
  const member = { userId: 3, role: 'MEMBER' as const };

  it('không ai tự đổi role / tự gỡ chính mình', () => {
    expect(canManageMember('ADMIN', 1, admin)).toBe(false);
    expect(canManageMember('PM', 2, pm)).toBe(false);
  });

  it('ADMIN quản lý được mọi người khác, kể cả ADMIN khác', () => {
    expect(canManageMember('ADMIN', 9, admin)).toBe(true);
    expect(canManageMember('ADMIN', 9, member)).toBe(true);
  });

  it('PM không đụng được vào ADMIN nhưng quản lý được các role còn lại', () => {
    expect(canManageMember('PM', 9, admin)).toBe(false);
    expect(canManageMember('PM', 9, pm)).toBe(true);
    expect(canManageMember('PM', 9, member)).toBe(true);
  });

  it('MEMBER, GUEST hoặc chưa biết mình là ai thì không quản lý được', () => {
    expect(canManageMember('MEMBER', 9, member)).toBe(false);
    expect(canManageMember('GUEST', 9, member)).toBe(false);
    expect(canManageMember('ADMIN', null, member)).toBe(false);
    expect(canManageMember(null, 9, member)).toBe(false);
  });
});

describe('canManageInvitation', () => {
  it('PM không gửi lại / thu hồi được lời mời role ADMIN', () => {
    expect(canManageInvitation('PM', 'ADMIN')).toBe(false);
    expect(canManageInvitation('PM', 'MEMBER')).toBe(true);
    expect(canManageInvitation('ADMIN', 'ADMIN')).toBe(true);
  });
});
