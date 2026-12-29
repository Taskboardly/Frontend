'use client';

import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ArrowRight,
  ChevronDown,
  CircleCheck,
  CircleX,
  Layers,
  LoaderCircle,
  MinusCircle,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import type { EntityId } from '@/config/interface';
import type {
  AiProposalItem,
  AiProposalItemResult,
  AiProposalState,
} from '@/types/ai-assistant';
import { issueFullPageHref } from '@/lib/issue-ref';
import { AiIssueLink } from './ai-issue-link';

interface BulkActionCardProps {
  boardId: EntityId;
  state: AiProposalState;
  onApply: (selectedKeys: string[]) => void;
  onCancel: () => void;
  className?: string;
}

/** Các field hiện thành "chip" gọn trên một dòng của card sắp tạo. */
const CHIP_KEYS = [
  'column',
  'priority',
  'assignee',
  'issueType',
  'version',
  'dueDate',
  'estimatedHours',
];

const clip = (value: string | null | undefined, max = 120) => {
  if (!value) return value ?? '';
  return value.length > max ? `${value.slice(0, max)}…` : value;
};

/**
 * Đề xuất tạo / sửa NHIỀU card: mỗi dòng có ô chọn để bỏ bớt trước khi áp
 * dụng, áp dụng tuần tự và hiện kết quả từng dòng (thành công / lỗi / bỏ qua).
 */
export function BulkActionCard({
  boardId,
  state,
  onApply,
  onCancel,
  className,
}: BulkActionCardProps) {
  const { t } = useTranslation();
  const { proposal, status } = state;
  const items = useMemo(() => proposal.items ?? [], [proposal.items]);
  const results = useMemo(
    () => new Map((state.itemResults ?? []).map(r => [r.key, r])),
    [state.itemResults]
  );
  const [selected, setSelected] = useState<Set<string>>(
    () => new Set(items.map(item => item.key))
  );

  const busy = status === 'applying';
  const editable = status === 'pending';
  const isFinal = status === 'applied' || status === 'cancelled';
  const failedKeys = items
    .filter(item => results.get(item.key)?.status === 'failed')
    .map(item => item.key);
  const appliedCount = items.filter(
    item => results.get(item.key)?.status === 'applied'
  ).length;
  const processedCount = items.filter(item => {
    const result = results.get(item.key)?.status;
    return result === 'applied' || result === 'failed';
  }).length;

  const toggle = (key: string) =>
    setSelected(prev => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  const allSelected = selected.size === items.length;

  return (
    <div
      className={cn(
        'animate-pop overflow-hidden rounded-card border border-line bg-card text-sm shadow-card transition-opacity duration-200 ease-soft',
        status === 'cancelled' && 'opacity-60',
        className
      )}
    >
      <div className="flex items-center gap-2 bg-fill px-4 py-2.5 text-[12.5px] font-semibold text-muted">
        <Layers className="size-3.5 flex-none" aria-hidden="true" />
        <span className="min-w-0 flex-1 truncate">
          {t('aiAssistant.proposal.heading')} ·{' '}
          {t(`aiAssistant.proposal.type.${proposal.type}`, {
            count: items.length,
          })}
        </span>
        {editable && items.length > 1 && (
          <button
            type="button"
            className="text-[12px] font-medium text-accent hover:underline"
            onClick={() =>
              setSelected(
                allSelected ? new Set() : new Set(items.map(item => item.key))
              )
            }
          >
            {allSelected
              ? t('aiAssistant.bulk.selectNone')
              : t('aiAssistant.bulk.selectAll')}
          </button>
        )}
      </div>

      {proposal.reason && (
        <p className="border-b border-line px-4 py-2.5 text-pretty text-[13px] leading-relaxed text-muted">
          {proposal.reason}
        </p>
      )}

      <ul className="max-h-[420px] divide-y divide-line overflow-y-auto">
        {items.map((item, index) => (
          <BulkRow
            key={item.key}
            index={index}
            boardId={boardId}
            item={item}
            result={results.get(item.key)}
            applying={busy}
            checked={selected.has(item.key)}
            editable={editable}
            onToggle={() => toggle(item.key)}
          />
        ))}
      </ul>

      {status === 'failed' && state.error && (
        <p className="mx-4 mb-2 mt-1 rounded-[10px] bg-danger-soft px-3 py-2 text-[13px] text-danger">
          {t('aiAssistant.bulk.someFailed', { count: failedKeys.length })}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-2.5">
        {isFinal ? (
          <span
            className={cn(
              'flex items-center gap-1.5 py-1.5 text-[13px] font-medium',
              status === 'applied' ? 'text-accent-text' : 'text-muted'
            )}
          >
            {status === 'applied' && (
              <CircleCheck className="size-4 flex-none" aria-hidden="true" />
            )}
            {status === 'applied'
              ? t('aiAssistant.bulk.appliedCount', { count: appliedCount })
              : t('aiAssistant.proposal.cancelled')}
          </span>
        ) : (
          <>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onCancel}
              disabled={busy}
            >
              {t('aiAssistant.proposal.cancel')}
            </Button>
            {status === 'failed' ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onApply(failedKeys)}
              >
                {t('aiAssistant.bulk.retryFailed', {
                  count: failedKeys.length,
                })}
              </Button>
            ) : (
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={() => onApply([...selected])}
                disabled={busy || selected.size === 0}
              >
                {busy && (
                  <LoaderCircle className="animate-spin" aria-hidden="true" />
                )}
                {busy
                  ? t('aiAssistant.bulk.progress', {
                      done: processedCount,
                      total: selected.size,
                    })
                  : t(`aiAssistant.proposal.apply.${proposal.type}`, {
                      count: selected.size,
                    })}
              </Button>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function BulkRow({
  index,
  boardId,
  item,
  result,
  applying,
  checked,
  editable,
  onToggle,
}: {
  index: number;
  boardId: EntityId;
  item: AiProposalItem;
  result?: AiProposalItemResult;
  applying: boolean;
  checked: boolean;
  editable: boolean;
  onToggle: () => void;
}) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const isCreate = item.type === 'create_card';
  const title = isCreate
    ? (item.fields.find(field => field.key === 'title')?.after ?? '')
    : (item.card?.title ?? '');
  const description = item.fields.find(field => field.key === 'description');
  const chips = isCreate
    ? item.fields.filter(field => CHIP_KEYS.includes(field.key))
    : [];
  const diffs = isCreate
    ? []
    : item.fields.filter(field => field.key !== 'description');
  const id = `bulk-${item.key}`;
  const cardId = result?.cardId ?? item.card?.id;

  return (
    <li
      className={cn(
        'px-4 py-2.5 transition-opacity',
        !checked && editable && 'opacity-55',
        result?.status === 'skipped' && 'opacity-55'
      )}
    >
      <div className="flex items-start gap-2.5">
        <span className="mt-[3px] flex size-4 flex-none items-center justify-center">
          {editable ? (
            <input
              id={id}
              type="checkbox"
              checked={checked}
              onChange={onToggle}
              className="size-4 cursor-pointer accent-[var(--accent)]"
              aria-label={t('aiAssistant.bulk.include', { title })}
            />
          ) : (
            <RowStatus result={result} applying={applying} />
          )}
        </span>
        <div className="min-w-0 flex-1">
          <label
            htmlFor={editable ? id : undefined}
            className={cn(
              'block text-[13.5px] font-medium leading-snug text-ink',
              editable && 'cursor-pointer'
            )}
          >
            {item.card && !isCreate ? (
              <AiIssueLink
                href={issueFullPageHref(boardId, item.card)}
                className="mr-1 tabular-nums text-accent hover:underline"
              >
                {item.card.cardCode}
              </AiIssueLink>
            ) : (
              <span className="mr-1 tabular-nums text-muted">{index + 1}.</span>
            )}
            {title}
          </label>

          {chips.length > 0 && (
            <div className="mt-1 flex flex-wrap gap-1">
              {chips.map(field => (
                <span
                  key={field.key}
                  className="rounded-full bg-fill px-2 py-0.5 text-[11.5px] text-muted"
                  title={t(`aiAssistant.fields.${field.key}`, {
                    defaultValue: field.label,
                  })}
                >
                  {field.key === 'estimatedHours'
                    ? `${field.after}h`
                    : field.after}
                </span>
              ))}
            </div>
          )}

          {diffs.length > 0 && (
            <dl className="mt-1 space-y-0.5">
              {diffs.map(field => (
                <div
                  key={field.key}
                  className="flex flex-wrap items-center gap-x-1.5 text-[12.5px]"
                >
                  <dt className="text-muted">
                    {t(`aiAssistant.fields.${field.key}`, {
                      defaultValue: field.label,
                    })}
                    :
                  </dt>
                  <dd className="flex min-w-0 items-center gap-1.5">
                    <span className="text-muted line-through decoration-line-strong">
                      {clip(field.before, 40) || '—'}
                    </span>
                    <ArrowRight
                      className="size-3 flex-none text-muted"
                      aria-hidden="true"
                    />
                    <span className="font-medium text-ink">
                      {clip(field.after, 40) || '—'}
                    </span>
                  </dd>
                </div>
              ))}
            </dl>
          )}

          {description?.after && (
            <button
              type="button"
              onClick={() => setOpen(value => !value)}
              className="mt-1 flex items-center gap-1 text-[12px] text-muted hover:text-ink"
              aria-expanded={open}
            >
              <ChevronDown
                className={cn(
                  'size-3 transition-transform',
                  open && 'rotate-180'
                )}
                aria-hidden="true"
              />
              {t('aiAssistant.fields.description')}
            </button>
          )}
          {open && description?.after && (
            <p className="mt-1 whitespace-pre-wrap rounded-lg bg-fill px-2.5 py-2 text-[12.5px] leading-relaxed text-ink-2">
              {clip(description.after, 1200)}
            </p>
          )}

          {result?.status === 'failed' && result.error && (
            <p className="mt-1 text-[12px] text-danger">{result.error}</p>
          )}
          {result?.status === 'applied' && cardId && (
            <AiIssueLink
              href={issueFullPageHref(boardId, {
                id: cardId,
                cardCode: result.cardCode ?? item.card?.cardCode,
              })}
              className="mt-1 inline-block text-[12px] font-semibold text-accent hover:underline"
            >
              {t('aiAssistant.proposal.openCard')}
              {result.cardCode ? ` ${result.cardCode}` : ''}
            </AiIssueLink>
          )}
        </div>
      </div>
    </li>
  );
}

function RowStatus({
  result,
  applying,
}: {
  result?: AiProposalItemResult;
  applying: boolean;
}) {
  if (result?.status === 'applied') {
    return (
      <CircleCheck className="size-4 text-accent-text" aria-label="applied" />
    );
  }
  if (result?.status === 'failed') {
    return <CircleX className="size-4 text-danger" aria-label="failed" />;
  }
  if (result?.status === 'skipped') {
    return <MinusCircle className="size-4 text-muted" aria-label="skipped" />;
  }
  return applying ? (
    <LoaderCircle className="size-4 animate-spin text-muted" aria-hidden />
  ) : null;
}
