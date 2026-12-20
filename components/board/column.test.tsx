import { describe, expect, it, vi } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { DndContext } from '@dnd-kit/core';
import { SortableContext } from '@dnd-kit/sortable';

import { Column } from './column';
import { activeBoardReducer } from '@/redux/activeBoard/activeBoardSlice';
import { userReducer } from '@/redux/user/userSlice';
import type {
  Board,
  BoardMemberRole,
  Card,
  Column as ColumnType,
  LoginUserResponse,
} from '@/config/interface';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn() }),
  useParams: () => ({}),
}));
// Popup tạo card không liên quan tới kéo-thả, kéo theo nhiều query.
vi.mock('./add-card-popup', () => ({ AddCardPopup: () => null }));

const USER_ID = 1;
const card = {
  id: 11,
  boardId: 9,
  columnId: 1,
  position: 0,
  title: 'Card',
} as Card;
const column = {
  id: 1,
  boardId: 9,
  title: 'Todo',
  position: 0,
  cards: [card],
} as ColumnType;

const render = (role: BoardMemberRole) => {
  const store = configureStore({
    reducer: { activeBoard: activeBoardReducer, user: userReducer },
    preloadedState: {
      activeBoard: {
        currentActiveBoard: {
          id: 9,
          columns: [column],
          members: [{ userId: USER_ID, role }],
        } as unknown as Board,
      },
      user: {
        currentUser: { id: USER_ID } as LoginUserResponse,
        loading: false,
        error: null,
      },
    },
  });

  return renderToStaticMarkup(
    <Provider store={store}>
      <QueryClientProvider client={new QueryClient()}>
        <DndContext>
          <SortableContext items={[`column-${column.id}`]}>
            <Column column={column} />
          </SortableContext>
        </DndContext>
      </QueryClientProvider>
    </Provider>
  );
};

/** Số phần tử mang thuộc tính sortable của dnd-kit (tay nắm kéo được). */
const countDragHandles = (html: string) =>
  html.match(/aria-roledescription="sortable"/g)?.length ?? 0;

describe('Column drag handle by board role', () => {
  // Thứ tự cột chỉ đổi ở Cài đặt > Trạng thái: header cột không kéo được với
  // mọi vai trò, card vẫn kéo được với nhóm đóng góp.
  it.each<BoardMemberRole>(['ADMIN', 'PM', 'MEMBER'])(
    'keeps the column header static for %s but the card draggable',
    role => {
      const html = render(role);

      expect(html).not.toMatch(/<div[^>]*aria-roledescription="sortable"/);
      const header = html.match(/<header[\s\S]*?<\/header>/)?.[0] ?? '';
      expect(header).not.toBe('');
      expect(header).not.toContain('cursor-grab');
      expect(countDragHandles(html)).toBe(1);
      expect(html).toMatch(/<article[^>]*aria-roledescription="sortable"/);
    }
  );
});

describe('Column and card layering when idle', () => {
  it('does not promote an idle column or card to its own compositor layer', () => {
    // will-change thường trực làm Chrome bỏ ClearType cho chữ trong lớp → mờ.
    const html = render('ADMIN');

    expect(html).not.toContain('will-change');
  });
});
