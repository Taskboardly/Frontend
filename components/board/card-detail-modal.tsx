'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import type { EntityId } from '@/config/interface';
import { IssueDetail } from '@/app/(main)/project/[projectId]/issues/[id]/issue-detail';

interface CardDetailModalContextValue {
  /** Mở modal chi tiết của một card trên board. */
  open: (cardId: EntityId) => void;
  /** Đóng modal đang mở (nếu có). */
  close: () => void;
}

const CardDetailModalContext =
  createContext<CardDetailModalContextValue | null>(null);

/**
 * Card trên board dùng hook này để mở chi tiết trong modal. Trả về null khi
 * không nằm trong `CardDetailModalProvider` (vd. test render lẻ một cột).
 */
export const useCardDetailModal = () => useContext(CardDetailModalContext);

/** Các lớp phủ của antd đang mở: Esc là của chúng, không đóng modal. */
const ANTD_OPEN_POPUP_SELECTOR =
  '.ant-dropdown-open, .ant-select-open, .ant-picker-focused';

interface CardDetailModalProps {
  boardId: EntityId;
  cardId: EntityId;
  onClose: () => void;
}

/**
 * Sheet giữa màn chứa `IssueDetail` (cùng nội dung với inspector ở màn Issues):
 * loại, ưu tiên, tiêu đề, trạng thái, chi tiết, mô tả, tệp đính kèm, bình luận,
 * mốc thời gian. `IssueDetail` đã có toolbar riêng với nút ✕ nên sheet không
 * vẽ thêm header.
 */
function CardDetailModal({ boardId, cardId, onClose }: CardDetailModalProps) {
  const { t } = useTranslation();
  const panelRef = useRef<HTMLDivElement>(null);

  // Khoá cuộn nền, đưa focus vào sheet; đóng thì trả focus về thẻ vừa bấm.
  useEffect(() => {
    const previousFocus = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    panelRef.current?.focus();

    return () => {
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus?.();
    };
  }, []);

  // Esc đóng sheet, trừ khi phím này đang thuộc về thứ khác phía trên nó.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;

      const target = event.target as HTMLElement | null;
      // Đang gõ trong ô nhập / editor: Esc dùng để thoát khỏi ô đó.
      if (target?.closest('input, textarea, [contenteditable="true"]')) return;
      // Focus đang ở trong một dialog khác (hộp xác nhận xoá, AI drawer…).
      const dialog = target?.closest('[role="dialog"]');
      if (dialog && dialog !== panelRef.current) return;
      // Menu / select của antd đang mở: Esc đóng menu trước.
      if (document.querySelector(ANTD_OPEN_POPUP_SELECTOR)) return;
      // Có modal khác nằm trên (vd. xác nhận xoá): nó xử lý Esc.
      const modals = document.querySelectorAll('[aria-modal="true"]');
      if (modals[modals.length - 1] !== panelRef.current) return;

      onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  return createPortal(
    <div className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-5 md:p-7">
      <div
        aria-hidden="true"
        onClick={onClose}
        className="animate-fade-in absolute inset-0 bg-backdrop"
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={t('pageTitle.issueDetail')}
        tabIndex={-1}
        className="animate-sheet-in relative flex h-full max-h-[880px] w-full max-w-2xl flex-col overflow-hidden rounded-sheet border border-line bg-bg text-ink shadow-lift outline-none"
      >
        <IssueDetail boardId={boardId} cardId={cardId} onClose={onClose} />
      </div>
    </div>,
    document.body
  );
}

interface CardDetailModalProviderProps {
  boardId: EntityId;
  /** Gọi sau khi modal đóng (vd. tải lại board để thấy thay đổi vừa sửa). */
  onClose?: () => void;
  children: ReactNode;
}

/**
 * Giữ card đang mở và vẽ modal ở cấp board (ngoài cây DnD của từng thẻ) để
 * click bên trong modal không nổi bọt lên `onClick` của thẻ. Giá trị context
 * ổn định nên mở/đóng không làm các thẻ (memo) render lại.
 */
export function CardDetailModalProvider({
  boardId,
  onClose,
  children,
}: CardDetailModalProviderProps) {
  const [openCardId, setOpenCardId] = useState<EntityId | null>(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  const open = useCallback((cardId: EntityId) => setOpenCardId(cardId), []);
  const close = useCallback(() => {
    setOpenCardId(null);
    onCloseRef.current?.();
  }, []);

  const value = useMemo(() => ({ open, close }), [open, close]);

  return (
    <CardDetailModalContext.Provider value={value}>
      {children}
      {openCardId != null && (
        <CardDetailModal
          boardId={boardId}
          cardId={openCardId}
          onClose={close}
        />
      )}
    </CardDetailModalContext.Provider>
  );
}
