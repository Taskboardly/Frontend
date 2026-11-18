import { describe, expect, it } from 'vitest';
import { NextRequest } from 'next/server';
import { proxy } from './proxy';

const run = (path: string, loggedIn: boolean) =>
  proxy(
    new NextRequest(`http://localhost:3000${path}`, {
      headers: loggedIn ? { cookie: 'refreshToken=abc' } : undefined,
    })
  );

const location = (res: Response) => res.headers.get('location');

describe('proxy', () => {
  it.each([
    '/dashboard',
    '/project/12',
    '/project/12/add-issue',
    '/project/12/settings?tab=members',
    '/notifications',
    '/settings',
  ])('chưa đăng nhập mở %s → về /login kèm redirect', async path => {
    const res = await run(path, false);
    expect(res.status).toBe(307);
    const url = new URL(location(res)!);
    expect(url.pathname).toBe('/login');
    expect(url.searchParams.get('redirect')).toBe(path);
  });

  it('đã đăng nhập thì trang trong app đi tiếp', async () => {
    const res = await run('/project/12/add-issue', true);
    expect(location(res)).toBeNull();
  });

  it('trang công khai không bị chặn khi chưa đăng nhập', async () => {
    for (const path of ['/login', '/invitations/abc', '/403', '/terms']) {
      const res = await run(path, false);
      expect(location(res)).toBeNull();
    }
  });

  it('không khớp nhầm tiền tố của route được bảo vệ', async () => {
    const res = await run('/projectx', false);
    expect(location(res)).toBeNull();
  });

  it('đã đăng nhập mở /login → về /dashboard', async () => {
    const res = await run('/login', true);
    expect(new URL(location(res)!).pathname).toBe('/dashboard');
  });
});
