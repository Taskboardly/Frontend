import { describe, expect, it, vi } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import type { Column } from '@/config/interface';
import { StatusesTable } from './StatusesTable';

vi.mock('react-i18next', async importOriginal => ({
  ...(await importOriginal<typeof import('react-i18next')>()),
  useTranslation: () => ({ t: (key: string) => key }),
}));
vi.mock('@/components/modal/static-method-confirm', () => ({
  default: { open: vi.fn() },
}));

const LOCKED = 'settings.statuses.table.defaultLocked';

const renderRow = (over: Partial<Column>) =>
  renderToStaticMarkup(
    <StatusesTable
      boardId={1}
      data={[
        { id: 1, boardId: 1, title: 'To Do', position: 0, cards: [], ...over },
      ]}
      page={1}
      limit={10}
      onPageChange={() => {}}
      onPageSizeChange={() => {}}
      onDelete={() => {}}
      canManage
    />
  );

/** Thẻ <button> của nút xoá trong hàng. */
const deleteButton = (html: string) =>
  html.match(/<button[^>]*settings\.statuses\.table\.delete[^>]*>/)?.[0];

describe('StatusesTable delete action', () => {
  it('disables deleting a default status and explains why', () => {
    const html = renderRow({ isDefault: true });

    expect(deleteButton(html)).toMatch(/\sdisabled=""/);
    expect(html).toContain(`<span title="${LOCKED}"`);
  });

  it('keeps the lock when a default status was renamed', () => {
    const html = renderRow({ isDefault: true, title: 'Renamed' });

    expect(deleteButton(html)).toMatch(/\sdisabled=""/);
  });

  it('still allows deleting a status added by the user', () => {
    const html = renderRow({ isDefault: false, title: 'Review' });

    expect(deleteButton(html)).toBeDefined();
    expect(deleteButton(html)).not.toMatch(/\sdisabled=""/);
    expect(html).not.toContain(LOCKED);
  });
});
