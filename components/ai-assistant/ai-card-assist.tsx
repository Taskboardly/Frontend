'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import {
  CircleCheck,
  Copy,
  LoaderCircle,
  Sparkles,
  Undo2,
  X,
} from 'lucide-react';
import { AiService } from '@/lib/apis/ai';
import { Button } from '@/components/ui/button';
import { toastHelpers } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import type { EntityId } from '@/config/interface';
import type {
  AiSimilarCard,
  AiSuggestCardResponse,
} from '@/types/ai-assistant';
import { issueHref } from '@/lib/issue-ref';

/** Trường của form tạo/sửa card mà AI có thể điền. */
export type AiAssistPatch = Partial<{
  description: string;
  issueType: string;
  priority: string;
  assignee: string;
  estimatedHours: string;
}>;

type Option = { value: string; label: string };

const MIN_TITLE = 3;
const SIMILAR_MIN_TITLE = 6;
const SIMILAR_DEBOUNCE_MS = 700;

const useDebounced = <T,>(value: T, delay: number) => {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
};

/* ─── Cảnh báo card tương tự (E) ─── */

interface AiSimilarCardsHintProps {
  boardId?: EntityId;
  title: string;
  description?: string;
  excludeCardId?: EntityId;
  /** Kết quả có sẵn từ lần "AI điền giúp" — khỏi gọi lại. */
  override?: AiSimilarCard[] | null;
  className?: string;
}

/**
 * Gõ tiêu đề xong (dừng ~0,7s) thì hỏi BE card tương tự trong board (embedding
 * hoặc từ khoá, không tốn hạn mức AI). Có kết quả mới hiện, ẩn được.
 */
export function AiSimilarCardsHint({
  boardId,
  title,
  description,
  excludeCardId,
  override,
  className,
}: AiSimilarCardsHintProps) {
  const { t } = useTranslation();
  const query = useDebounced(title.trim(), SIMILAR_DEBOUNCE_MS);
  const [hiddenFor, setHiddenFor] = useState<string | null>(null);

  const { data } = useQuery({
    queryKey: ['ai-similar-cards', boardId, query, excludeCardId],
    queryFn: () =>
      AiService.similarCards({
        boardId: boardId!,
        title: query,
        description: description?.slice(0, 2000) || undefined,
        excludeCardId,
      }),
    enabled: !!boardId && query.length >= SIMILAR_MIN_TITLE && !override,
    staleTime: 60_000,
    retry: false,
  });

  const items = override ?? data?.items ?? [];
  if (!boardId || items.length === 0 || hiddenFor === query) return null;

  return (
    <div
      role="status"
      className={cn(
        'animate-pop rounded-card bg-warn-soft px-3.5 py-2.5 text-[13px]',
        className
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-semibold text-ink">
            {t('aiAssistant.assist.similarTitle')}
          </p>
          <p className="text-[12.5px] text-muted">
            {t('aiAssistant.assist.similarHint')}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setHiddenFor(query)}
          className="rounded p-1 text-muted hover:bg-hover hover:text-ink"
          aria-label={t('aiAssistant.assist.hide')}
        >
          <X className="size-3.5" aria-hidden="true" />
        </button>
      </div>
      <ul className="mt-2 space-y-1">
        {items.slice(0, 4).map(card => (
          <li key={card.cardId} className="flex min-w-0 items-center gap-2">
            <Link
              href={issueHref(boardId, {
                id: card.cardId,
                cardCode: card.cardCode,
              })}
              target="_blank"
              className="min-w-0 truncate font-medium text-accent hover:underline"
            >
              <span className="tabular-nums">{card.cardCode}</span> {card.title}
            </Link>
            <span
              className={cn(
                'flex-none rounded-full px-2 py-0.5 text-[11.5px]',
                card.isDone
                  ? 'bg-accent-soft text-accent-text'
                  : 'bg-fill text-muted'
              )}
            >
              {card.isDone ? t('aiAssistant.assist.done') : card.status}
            </span>
            <span className="flex-none text-[11.5px] tabular-nums text-muted">
              {Math.round(card.score * 100)}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ─── Nút "AI viết mô tả" trong editor (B) ─── */

interface AiDescribeButtonProps {
  boardId?: EntityId;
  title: string;
  description: string;
  excludeCardId?: EntityId;
  onChange: (description: string) => void;
}

/**
 * Viết (hoặc viết lại cho có cấu trúc) mô tả từ tiêu đề + mô tả đang có, điền
 * thẳng vào editor. Giữ bản cũ để hoàn tác.
 */
export function AiDescribeButton({
  boardId,
  title,
  description,
  excludeCardId,
  onChange,
}: AiDescribeButtonProps) {
  const { t } = useTranslation();
  const [previous, setPrevious] = useState<string | null>(null);
  const mutation = useMutation({
    mutationFn: () =>
      AiService.suggestCard({
        boardId: boardId!,
        title: title.trim(),
        description: description.trim() || undefined,
        excludeCardId,
        fields: ['description'],
      }),
    onSuccess: result => {
      const next = result.suggestion.description;
      if (!next) {
        toastHelpers.info({ description: t('aiAssistant.assist.nothing') });
        return;
      }
      setPrevious(description);
      onChange(next);
    },
  });

  if (!boardId) return null;

  if (previous !== null && !mutation.isPending) {
    return (
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="gap-1.5 px-2.5 text-[13px]"
        onClick={() => {
          onChange(previous);
          setPrevious(null);
        }}
      >
        <Undo2 aria-hidden="true" />
        {t('aiAssistant.assist.undo')}
      </Button>
    );
  }

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      className="gap-1.5 px-2.5 text-[13px]"
      disabled={mutation.isPending || title.trim().length < MIN_TITLE}
      title={
        title.trim().length < MIN_TITLE
          ? t('aiAssistant.assist.needTitle')
          : undefined
      }
      onClick={() => mutation.mutate()}
    >
      {mutation.isPending ? (
        <LoaderCircle className="animate-spin" aria-hidden="true" />
      ) : (
        <Sparkles className="text-accent" aria-hidden="true" />
      )}
      {mutation.isPending
        ? t('aiAssistant.assist.describing')
        : t('aiAssistant.assist.describe')}
    </Button>
  );
}

/* ─── "AI điền giúp": gợi ý loại, ưu tiên, người làm, giờ, mô tả (B) ─── */

interface AiFillAssistProps {
  boardId?: EntityId;
  title: string;
  description: string;
  excludeCardId?: EntityId;
  current: AiAssistPatch;
  issueTypeOptions: Option[];
  priorityOptions: Option[];
  userOptions: Option[];
  onApply: (patch: AiAssistPatch) => void;
  /** Báo kết quả card trùng để AiSimilarCardsHint dùng lại. */
  onDuplicates?: (items: AiSimilarCard[]) => void;
  className?: string;
}

type Row = {
  key: keyof AiAssistPatch;
  label: string;
  value: string;
  display: string;
};

export function AiFillAssist({
  boardId,
  title,
  description,
  excludeCardId,
  current,
  issueTypeOptions,
  priorityOptions,
  userOptions,
  onApply,
  onDuplicates,
  className,
}: AiFillAssistProps) {
  const { t } = useTranslation();
  const [result, setResult] = useState<AiSuggestCardResponse | null>(null);
  const [checked, setChecked] = useState<Set<string>>(new Set());

  const labelOf = (options: Option[], value: string) =>
    options.find(option => option.value === value)?.label ?? value;

  const toRows = (response: AiSuggestCardResponse): Row[] => {
    const s = response.suggestion;
    const rows: Row[] = [];
    if (s.issueTypeId != null) {
      const value = String(s.issueTypeId);
      rows.push({
        key: 'issueType',
        label: t('aiAssistant.fields.issueType'),
        value,
        display: labelOf(issueTypeOptions, value),
      });
    }
    if (s.priority != null) {
      const value = String(s.priority);
      rows.push({
        key: 'priority',
        label: t('aiAssistant.fields.priority'),
        value,
        display: labelOf(priorityOptions, value),
      });
    }
    if (s.assigneeUserId != null) {
      const value = String(s.assigneeUserId);
      rows.push({
        key: 'assignee',
        label: t('aiAssistant.fields.assignee'),
        value,
        display: labelOf(userOptions, value),
      });
    }
    if (s.estimatedHours) {
      rows.push({
        key: 'estimatedHours',
        label: t('aiAssistant.fields.estimatedHours'),
        value: s.estimatedHours,
        display: `${s.estimatedHours}h`,
      });
    }
    if (s.description) {
      rows.push({
        key: 'description',
        label: t('aiAssistant.fields.description'),
        value: s.description,
        display: s.description,
      });
    }
    return rows;
  };

  const mutation = useMutation({
    mutationFn: () =>
      AiService.suggestCard({
        boardId: boardId!,
        title: title.trim(),
        description: description.trim() || undefined,
        excludeCardId,
      }),
    onSuccess: response => {
      setResult(response);
      onDuplicates?.(response.duplicates);
      // Mặc định chỉ chọn ô đang trống: không ghi đè thứ người dùng đã nhập.
      setChecked(
        new Set(
          toRows(response)
            .filter(row => !current[row.key]?.trim())
            .map(row => row.key)
        )
      );
    },
  });

  if (!boardId) return null;
  const rows = result ? toRows(result) : [];
  const tooShort = title.trim().length < MIN_TITLE;

  const apply = () => {
    const patch: AiAssistPatch = {};
    for (const row of rows) {
      if (checked.has(row.key)) patch[row.key] = row.value;
    }
    onApply(patch);
    setResult(null);
    toastHelpers.success({ description: t('aiAssistant.assist.applied') });
  };

  return (
    <div className={cn('space-y-2', className)}>
      {!result && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="gap-1.5"
          disabled={mutation.isPending || tooShort}
          title={tooShort ? t('aiAssistant.assist.needTitle') : undefined}
          onClick={() => mutation.mutate()}
        >
          {mutation.isPending ? (
            <LoaderCircle className="animate-spin" aria-hidden="true" />
          ) : (
            <Sparkles className="text-accent" aria-hidden="true" />
          )}
          {mutation.isPending
            ? t('aiAssistant.assist.filling')
            : t('aiAssistant.assist.fill')}
        </Button>
      )}

      {result && (
        <div className="animate-pop overflow-hidden rounded-card border border-line bg-card shadow-card">
          <div className="flex items-center gap-2 bg-fill px-4 py-2.5 text-[12.5px] font-semibold text-muted">
            <Sparkles
              className="size-3.5 flex-none text-accent"
              aria-hidden="true"
            />
            <span className="flex-1">{t('aiAssistant.assist.title')}</span>
            <span className="font-normal tabular-nums">{result.model}</span>
          </div>
          {rows.length === 0 ? (
            <p className="px-4 py-3 text-[13px] text-muted">
              {t('aiAssistant.assist.nothing')}
            </p>
          ) : (
            <ul className="divide-y divide-line">
              {rows.map(row => {
                const id = `ai-fill-${row.key}`;
                const replacing = !!current[row.key]?.trim();
                return (
                  <li
                    key={row.key}
                    className="flex items-start gap-2.5 px-4 py-2"
                  >
                    <input
                      id={id}
                      type="checkbox"
                      className="mt-[3px] size-4 flex-none cursor-pointer accent-[var(--accent)]"
                      checked={checked.has(row.key)}
                      onChange={() =>
                        setChecked(prev => {
                          const next = new Set(prev);
                          if (next.has(row.key)) next.delete(row.key);
                          else next.add(row.key);
                          return next;
                        })
                      }
                    />
                    <label
                      htmlFor={id}
                      className="grid min-w-0 flex-1 cursor-pointer grid-cols-[110px_minmax(0,1fr)] gap-x-3 text-[13px]"
                    >
                      <span className="text-muted">
                        {row.label}
                        {replacing && row.key === 'description' && (
                          <span className="block text-[11.5px]">
                            {t('aiAssistant.assist.replaceDescription')}
                          </span>
                        )}
                      </span>
                      <span
                        className={cn(
                          'min-w-0 break-words font-medium text-ink',
                          row.key === 'description' &&
                            'line-clamp-4 whitespace-pre-wrap font-normal text-ink-2'
                        )}
                      >
                        {row.display}
                      </span>
                    </label>
                    {row.key === 'description' && (
                      <button
                        type="button"
                        className="rounded p-1 text-muted hover:bg-hover hover:text-ink"
                        aria-label={t('aiAssistant.copy')}
                        onClick={() => {
                          void navigator.clipboard?.writeText(row.value);
                          toastHelpers.success({
                            description: t('aiAssistant.copied'),
                          });
                        }}
                      >
                        <Copy className="size-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
          {result.suggestion.reasoning && (
            <p className="border-t border-line px-4 py-2.5 text-pretty text-[12.5px] leading-relaxed text-muted">
              {result.suggestion.reasoning}
            </p>
          )}
          <div className="flex items-center justify-end gap-2 border-t border-line px-4 py-2.5">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setResult(null)}
            >
              {t('aiAssistant.assist.dismiss')}
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={checked.size === 0}
              onClick={apply}
              className="gap-1.5"
            >
              <CircleCheck aria-hidden="true" />
              {t('aiAssistant.assist.applyAll')}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
